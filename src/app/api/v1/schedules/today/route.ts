import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getAuthUser, unauthorizedResponse } from "@/lib/auth";
import { getUserTimezone, getUserToday } from "@/lib/timezone";
import { getActiveSemesterFilter } from "@/lib/semester-migration";

export async function GET(req: NextRequest) {
  const user = await getAuthUser();
  if (!user) return unauthorizedResponse();

  const searchParams = req.nextUrl.searchParams;
  const semesterId = searchParams.get("semesterId");

  const tz = await getUserTimezone(user.id);
  const { dayOfWeek, dateStr: todayStr } = getUserToday(tz);
  // AttendanceRecord.date is @db.Date (no time component), so use exact date match
  const todayDateForQuery = new Date(todayStr);

  // The widget (the only caller) never passes semesterId, which fell through to no
  // semester filtering at all — every profile's classes showed up in "today's schedule".
  const { filter: activeSemesterFilter } = semesterId ? { filter: { semesterId } } : await getActiveSemesterFilter(user.id);

  const whereClause: any = { userId: user.id, dayOfWeek, isActive: true };
  if (Object.keys(activeSemesterFilter).length > 0) {
    whereClause.subject = activeSemesterFilter;
  }

  const [schedules, extraClasses, holidays] = await Promise.all([
    prisma.schedule.findMany({
      where: whereClause,
      include: {
        subject: {
          select: {
            id: true,
            name: true,
            colorHex: true,
            currentPercentage: true,
            minAttendancePct: true,
            totalClassesHeld: true,
            totalPresent: true,
            totalLate: true,
            streakCount: true,
          },
        },
      },
      orderBy: { startTime: "asc" },
    }),
    prisma.scheduleOverride.findMany({
      where: {
        userId: user.id,
        date: todayDateForQuery,
        type: "extra",
        ...(Object.keys(activeSemesterFilter).length > 0 ? { subject: activeSemesterFilter } : {}),
      },
      include: {
        subject: {
          select: {
            id: true,
            name: true,
            colorHex: true,
            currentPercentage: true,
            minAttendancePct: true,
            totalClassesHeld: true,
            totalPresent: true,
            totalLate: true,
            streakCount: true,
          },
        },
      },
    }),
    prisma.holiday.findMany({
      where: {
        date: todayDateForQuery,
        semester: { userId: user.id, isCurrent: true },
      },
    }),
  ]);

  const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  if (holidays.length > 0) {
    return Response.json({
      date: todayStr,
      dayName: dayNames[dayOfWeek],
      classes: [],
      isHoliday: true,
      holidayName: holidays[0].name,
    });
  }

  // Check which ones have attendance marked today (exact date match for @db.Date)
  const todayRecords = await prisma.attendanceRecord.findMany({
    where: {
      userId: user.id,
      date: todayDateForQuery,
    },
  });

  const markedMap = new Map(
    todayRecords.map((r) => [`${r.subjectId}-${r.scheduleId || ""}`, r])
  );

  const regularClasses = schedules.map((s) => {
    const key = `${s.subjectId}-${s.id}`;
    const record = markedMap.get(key);
    const pct = s.subject.currentPercentage;
    const min = s.subject.minAttendancePct;
    const buffer = pct - min;
    return {
      scheduleId: s.id,
      subjectId: s.subject.id,
      subjectName: s.subject.name,
      colorHex: s.subject.colorHex,
      startTime: s.startTime,
      endTime: s.endTime,
      room: s.room,
      currentPct: pct,
      minPct: min,
      statusColor: buffer >= 10 ? "green" : buffer >= 0 ? "yellow" : "red",
      streakCount: s.subject.streakCount,
      attendanceMarked: !!record,
      attendanceStatus: record?.status || null,
      isExtra: false,
    };
  });

  const extraClassList = extraClasses.map((s) => {
    // For extra classes, scheduleId in attendance record might be the override ID or null.
    // If it's a direct override link, use it. Otherwise, rely on subject match if we want, but better use the override ID.
    const key = `${s.subjectId}-${s.id}`;
    let record = markedMap.get(key);
    if (!record) {
      // Fallback: any unmarked record for this subject today that isn't mapped to a schedule
      const fallbackRecord = todayRecords.find(r => r.subjectId === s.subjectId && !r.scheduleId);
      if (fallbackRecord) record = fallbackRecord;
    }

    const pct = s.subject.currentPercentage;
    const min = s.subject.minAttendancePct;
    const buffer = pct - min;
    
    // Extract room from note if present "Extra Class (Room: ...)" or "Extra Class: Topic (Room: ...)"
    const roomMatch = s.note?.match(/\((.*?)\)/);
    const room = roomMatch ? roomMatch[1] : "";

    return {
      scheduleId: s.id, // Using override ID as scheduleId so attendance gets linked
      subjectId: s.subject.id,
      subjectName: s.subject.name,
      colorHex: s.subject.colorHex,
      startTime: s.originalTime || "00:00",
      endTime: s.newTime || "00:00",
      room: room,
      currentPct: pct,
      minPct: min,
      statusColor: buffer >= 10 ? "green" : buffer >= 0 ? "yellow" : "red",
      streakCount: s.subject.streakCount,
      attendanceMarked: !!record,
      attendanceStatus: record?.status || null,
      isExtra: true,
      weight: s.weight,
    };
  });

  const classes = [...regularClasses, ...extraClassList].sort((a, b) => a.startTime.localeCompare(b.startTime));

  return Response.json({ date: todayStr, dayName: dayNames[dayOfWeek], classes });
}
