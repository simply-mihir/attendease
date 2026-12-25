import { NextResponse } from "next/server";
import { getAuthUser, unauthorizedResponse } from "@/lib/auth";
import { prisma, ensureSchema } from "@/lib/db";
import { cachedJson, serverCache, invalidateServerCache } from "@/lib/api-cache";
import { calcOverallStreak } from "@/lib/streak-calc";
import { getUserTimezone, getUserToday } from "@/lib/timezone";
import { calculateAttendance } from "@/lib/attendance-calc";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSchema();
  const user = await getAuthUser();
  if (!user) return unauthorizedResponse();

  // Use user's timezone to determine "today" correctly
  const tz = await getUserTimezone(user.id);
  const { dayOfWeek, dateStr } = getUserToday(tz);
  // AttendanceRecord.date is @db.Date (no time component), so use exact date match
  const todayDateForQuery = new Date(dateStr);

  const activeSemester = await prisma.semester.findFirst({
    where: { userId: user.id, isCurrent: true },
    include: { holidays: true, examPeriods: true },
  });

  // Build semester filter — try active semester first, fall back to all subjects.
  // That "show everything" fallback only stays safe for users who've never used degree
  // profiles (at most one semester "line", so there's nothing to leak). Once a user has
  // profiles, having no active semester means the *current profile* just doesn't have
  // one yet (e.g. a brand-new profile) — falling back to unfiltered would instead show
  // every other profile's subjects too, defeating the point of switching profiles.
  const hasProfiles = activeSemester
    ? true // irrelevant when we already have a semester to filter by
    : (await prisma.degreeProfile.count({ where: { userId: user.id } })) > 0;
  const semesterFilter = activeSemester
    ? { semesterId: activeSemester.id }
    : hasProfiles
    ? { semesterId: "__no_active_semester__" } // matches nothing — current profile has no semester yet
    : {};

  // 7 parallel queries including overall streak, orphan count, and extra classes
  const [dbUser, subjects, todayRecords, schedules, currentStreak, orphanCount, extraClasses] = await Promise.all([
    prisma.user.findUnique({
      where: { id: user.id },
      select: { name: true },
    }),
    prisma.subject.findMany({
      where: {
        userId: user.id,
        isArchived: false,
        ...semesterFilter,
      },
      select: {
        id: true,
        name: true,
        code: true,
        colorHex: true,
        icon: true,
        totalClassesHeld: true,
        totalPresent: true,
        totalLate: true,
        totalAbsent: true,
        minAttendancePct: true,
        currentPercentage: true,
        streakCount: true,
        longestStreak: true,
        semesterId: true,
      },
    }),
    prisma.attendanceRecord.findMany({
      where: {
        subject: { userId: user.id },
        date: todayDateForQuery,
      },
      select: { subjectId: true, status: true, id: true, scheduleId: true },
    }),
    prisma.schedule.findMany({
      where: {
        // Scoped the same way as the subjects list above — otherwise "Today's Classes"
        // kept showing every profile's schedule regardless of which one was active.
        subject: { userId: user.id, isArchived: false, ...semesterFilter },
        dayOfWeek,
      },
      include: {
        subject: {
          select: {
            id: true,
            name: true,
            colorHex: true,
            icon: true,
            code: true,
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
    serverCache(`streak:${user.id}`, 30, () => calcOverallStreak(user.id)),
    prisma.subject.count({
      where: { userId: user.id, semesterId: null },
    }),
    prisma.scheduleOverride.findMany({
      where: {
        userId: user.id,
        date: todayDateForQuery,
        type: "extra",
        // Same semesterFilter as above — the previous activeSemester-only check had the
        // same gap: when there's no active semester because the current *profile* just
        // doesn't have one yet, this fell through to showing every profile's "extra"
        // classes for today instead of none.
        subject: { ...semesterFilter },
      },
      include: {
        subject: {
          select: {
            id: true,
            name: true,
            colorHex: true,
            icon: true,
            code: true,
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
  ]);

  const userName = dbUser?.name || user.name || "Student";

  // Fallback: link truly orphaned subjects (semesterId: null — e.g. created before any
  // semester existed) into the active semester, and show them in the meantime.
  //
  // This used to match every subject NOT in the active semester (semesterId: { not:
  // activeSemester.id }), not just true orphans — harmless back when a user could only
  // ever have one semester "line", but with degree profiles now able to coexist, a
  // brand-new profile's brand-new semester legitimately starts with 0 subjects. That
  // broader match would have reassigned EVERY other profile's subjects into it the
  // moment its dashboard loaded, silently merging unrelated profiles' data.
  let finalSubjects = subjects;
  if (subjects.length === 0 && activeSemester) {
    finalSubjects = await prisma.subject.findMany({
      where: { userId: user.id, isArchived: false, semesterId: null },
      select: {
        id: true, name: true, code: true, colorHex: true, icon: true,
        totalClassesHeld: true, totalPresent: true, totalLate: true,
        totalAbsent: true, minAttendancePct: true, currentPercentage: true,
        streakCount: true, longestStreak: true, semesterId: true,
      },
    });
    if (finalSubjects.length > 0) {
      await prisma.subject.updateMany({
        where: { userId: user.id, isArchived: false, semesterId: null },
        data: { semesterId: activeSemester.id },
      });
    }
  }

  // Build subjects with computed stats
  const subjectsWithStats = finalSubjects.map((s) => {
    const pct = s.totalClassesHeld > 0 ? s.currentPercentage : 100;
    const min = s.minAttendancePct || 75;
    const buffer = pct - min;
    // minAttendancePct is user-configurable in [0, 100]; delegate to calculateAttendance
    // so the 0%/100% boundary cases (division by zero) are handled in one place.
    const { canSkipCount, mustAttendCount } = calculateAttendance({
      totalClasses: s.totalClassesHeld,
      totalPresent: s.totalPresent,
      totalLate: s.totalLate,
      totalAbsent: s.totalAbsent,
      totalExcused: 0,
      minRequiredPct: min,
    });
    return {
      ...s,
      currentPercentage: pct,
      statusColor: buffer >= 10 ? "green" : buffer >= 0 ? "yellow" : "red",
      statusLabel: buffer >= 0 ? "On track" : "Action needed",
      canSkipCount,
      mustAttendCount,
    };
  });

  // Build today's schedule with complete attendance status and stats
  const regularSchedule = schedules.map((s) => {
    const record = todayRecords.find((r) => r.subjectId === s.subjectId && (!r.scheduleId || r.scheduleId === s.id)) || todayRecords.find((r) => r.subjectId === s.subjectId) || null;
    const pct = s.subject.totalClassesHeld > 0 ? s.subject.currentPercentage : 100;
    const min = s.subject.minAttendancePct || 75;
    const buffer = pct - min;
    return {
      ...s,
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
      attendance: record,
      isExtra: false,
    };
  });

  const extraClassList = extraClasses.map((s) => {
    let record = todayRecords.find((r) => r.subjectId === s.subjectId && r.scheduleId === s.id) || null;
    if (!record) {
      const fallbackRecord = todayRecords.find(r => r.subjectId === s.subjectId && !r.scheduleId);
      if (fallbackRecord) record = fallbackRecord;
    }

    const pct = s.subject.totalClassesHeld > 0 ? s.subject.currentPercentage : 100;
    const min = s.subject.minAttendancePct || 75;
    const buffer = pct - min;
    
    // Extract room from note
    const roomMatch = s.note?.match(/\((.*?)\)/);
    const room = roomMatch ? roomMatch[1] : "";

    return {
      ...s,
      scheduleId: s.id,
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
      attendance: record,
      isExtra: true,
      weight: s.weight,
    };
  });

  const isHolidayToday = activeSemester?.holidays.some((h) => h.date.getTime() === todayDateForQuery.getTime());

  let todaySchedule: any[] = [];
  if (!isHolidayToday) {
    todaySchedule = [...regularSchedule, ...extraClassList].sort((a, b) => a.startTime.localeCompare(b.startTime));
  }

  // Stats
  const totalClasses = finalSubjects.reduce((sum, s) => sum + s.totalClassesHeld, 0);
  const totalAttended = finalSubjects.reduce((sum, s) => sum + s.totalPresent + s.totalLate, 0);
  const overallAttendance = totalClasses > 0 ? Math.round((totalAttended / totalClasses) * 100) : 100;
  const longestStreak = finalSubjects.reduce((max, s) => Math.max(max, s.longestStreak), 0);

  const dangerSubjects = subjectsWithStats.filter((s) => s.currentPercentage < (s.minAttendancePct || 75));

  return cachedJson({
    userName,
    currentStreak,
    longestStreak,
    todaySchedule,
    subjects: subjectsWithStats,
    stats: {
      totalSubjects: finalSubjects.length,
      totalClasses,
      totalAttended,
      overallAttendance,
      dangerCount: dangerSubjects.length,
    },
    dangerSubjects,
    isCurrentSemester: activeSemester ? true : false,
    semesterName: activeSemester?.name || null,
    activeSemester,
    orphanCount,
  }, 15);
}
