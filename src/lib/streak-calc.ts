import { prisma } from "@/lib/db";
import { getUserTimezone, getUserToday } from "@/lib/timezone";

export async function calcOverallStreak(userId: string): Promise<number> {
  // Anchor "today" to the user's own timezone (same as the rest of the app, e.g.
  // src/app/api/v1/dashboard/route.ts) instead of the server's local date. Using
  // the server's date here meant that for any user ahead of the server's timezone
  // (the app defaults users to Asia/Kolkata), the user's freshly-marked attendance
  // for their current calendar day wasn't considered "today" until the server's
  // UTC date caught up — making the streak look stale/wrong for several hours daily.
  const tz = await getUserTimezone(userId);
  const { dateStr: todayDateStr } = getUserToday(tz);
  const startOfToday = new Date(todayDateStr);

  // Only look back 365 days max — no need to fetch ancient records
  const lookbackDate = new Date(startOfToday);
  lookbackDate.setUTCDate(lookbackDate.getUTCDate() - 365);

  // 1. Fetch attendance records, exceptions, and exams within lookback window
  const [allRecords, exceptions, reminderExams, examPeriods] = await Promise.all([
    prisma.attendanceRecord.findMany({
      where: { userId, date: { gte: lookbackDate } },
      select: { date: true, status: true },
      orderBy: { date: "desc" },
    }),
    prisma.classException.findMany({
      where: { userId, date: { gte: lookbackDate } },
      select: { date: true },
    }),
    prisma.reminder.findMany({
      where: { userId, category: "exam", dueDate: { gte: lookbackDate }, isCompleted: false },
      select: { dueDate: true },
    }),
    prisma.examPeriod.findMany({
      where: { semester: { userId } },
      select: { startDate: true, endDate: true },
    }),
  ]);

  const exceptionDates = new Set(exceptions.map((e) => e.date.toISOString().slice(0, 10)));
  const examDates = new Set(reminderExams.map((e) => e.dueDate.toISOString().slice(0, 10)));
  
  for (const ep of examPeriods) {
    let current = new Date(ep.startDate);
    const end = new Date(ep.endDate);
    while (current <= end) {
      examDates.add(current.toISOString().slice(0, 10));
      current.setUTCDate(current.getUTCDate() + 1);
    }
  }

  // Group records by YYYY-MM-DD
  const recordsByDate = new Map<string, { hasAbsent: boolean; hasPresent: boolean; allCancelledOrHoliday: boolean }>();
  for (const r of allRecords) {
    const dStr = r.date.toISOString().slice(0, 10);
    const curr = recordsByDate.get(dStr) || { hasAbsent: false, hasPresent: false, allCancelledOrHoliday: true };

    if (r.status === "absent") {
      curr.hasAbsent = true;
      curr.allCancelledOrHoliday = false;
    } else if (r.status === "present" || r.status === "late" || r.status === "excused") {
      curr.hasPresent = true;
      curr.allCancelledOrHoliday = false;
    } else if (r.status !== "cancelled" && r.status !== "holiday") {
      curr.allCancelledOrHoliday = false;
    }
    recordsByDate.set(dStr, curr);
  }

  // Fetch active schedules to know which days of week have classes
  const userSchedules = await prisma.schedule.findMany({
    where: { userId, isActive: true },
    select: { dayOfWeek: true },
  });
  const scheduledDaysOfWeek = new Set(userSchedules.map((s) => s.dayOfWeek));

  let overallStreak = 0;
  const checkDate = new Date(startOfToday);

  // Check backwards up to 365 days.
  // checkDate is anchored at UTC midnight (see startOfToday above), so walk it with
  // UTC getters/setters throughout — mixing in local-time getDate()/getDay() here
  // would silently shift every day by one whenever the server's local timezone
  // isn't UTC.
  for (let i = 0; i < 365; i++) {
    const dow = checkDate.getUTCDay();
    const dStr = checkDate.toISOString().slice(0, 10);

    // If there is an exam on this day, it's an automatic streak increment!
    if (examDates.has(dStr)) {
      overallStreak++;
      checkDate.setUTCDate(checkDate.getUTCDate() - 1);
      continue;
    }

    // Saturdays (6) and Sundays (0) are non-working day exceptions
    if (dow === 0 || dow === 6) {
      checkDate.setUTCDate(checkDate.getUTCDate() - 1);
      continue;
    }

    // College / class exception date (holiday / cancelled)
    if (exceptionDates.has(dStr)) {
      checkDate.setUTCDate(checkDate.getUTCDate() - 1);
      continue;
    }

    const dayData = recordsByDate.get(dStr);

    if (dayData) {
      if (dayData.hasAbsent) {
        break; // Absence breaks overall streak!
      } else if (dayData.hasPresent) {
        overallStreak++;
      } else if (dayData.allCancelledOrHoliday) {
        // Class was cancelled / holiday -> DO NOT break streak! Continue to previous days.
        checkDate.setUTCDate(checkDate.getUTCDate() - 1);
        continue;
      }
    } else {
      // No attendance record for this working day
      if (i > 0 && scheduledDaysOfWeek.has(dow)) {
        // A past working day with scheduled classes was missed
        break;
      }
    }

    checkDate.setUTCDate(checkDate.getUTCDate() - 1);
  }

  return overallStreak;
}
