import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getAuthUser, unauthorizedResponse } from "@/lib/auth";
import { calculateAttendance } from "@/lib/attendance-calc";
import { getUserTimezone, getUserToday } from "@/lib/timezone";
import { getActiveSemesterFilter } from "@/lib/semester-migration";

interface GoalClassPlan {
  subjectName: string;
  colorHex: string;
  startTime: string;
  endTime: string;
  room: string | null;
  currentPct: number;
  projectedGoalPct: number;
  priority: "mandatory" | "recommended" | "optional";
  canSkipForGoal: number;
  scheduleId: string;
  subjectId: string;
  isOverride?: boolean;
  overrideType?: string | null;
}

/** Parse "HH:MM" to total minutes */
function timeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

/** Convert total minutes to "HH:MM" */
function minutesToTime(mins: number): string {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export async function GET(req: NextRequest) {
  const user = await getAuthUser();
  if (!user) return unauthorizedResponse();

  // Get user's goal settings
  const settings = await prisma.notificationSetting.findUnique({
    where: { userId: user.id },
  });

  const goalEnabled = settings?.goalModeEnabled ?? false;
  const goalType = settings?.goalType ?? "none";
  const goalPct = settings?.goalTargetPct ?? 85.0;

  if (!goalEnabled || goalType === "none") {
    return Response.json({
      goalPct,
      goalType: "none",
      goalSetupComplete: settings?.goalSetupComplete ?? false,
      goalEnabled: false,
      todaysPlan: [],
      summary: { mustAttend: 0, canSkip: 0, total: 0 },
    });
  }

  // Use timezone-aware day
  const tz = await getUserTimezone(user.id);
  const { dayOfWeek, dateStr } = getUserToday(tz);

  // This never filtered by semester, so today's goal plan mixed in classes from every
  // semester/degree profile the user has ever had, not just the active one.
  const { filter: semesterFilter } = await getActiveSemesterFilter(user.id);

  // Fetch regular schedules and today's overrides in parallel
  const [schedules, overrides, holidays] = await Promise.all([
    prisma.schedule.findMany({
      where: {
        userId: user.id,
        dayOfWeek,
        isActive: true,
        subject: { isArchived: false, ...semesterFilter },
      },
      include: {
        subject: {
          select: {
            id: true,
            name: true,
            colorHex: true,
            totalClassesHeld: true,
            totalPresent: true,
            totalLate: true,
            totalAbsent: true,
            totalExcused: true,
            minAttendancePct: true,
            currentPercentage: true,
          },
        },
      },
      orderBy: { startTime: "asc" },
    }),
    prisma.scheduleOverride.findMany({
      where: {
        userId: user.id,
        date: new Date(dateStr), // @db.Date matches UTC midnight perfectly
        // "cancel"/"reschedule"/"swap" are harmlessly inert if they don't match a
        // subjectId in the (already scoped) entries list below, but "extra" pushes
        // ov.subject directly — unscoped here, that could inject another profile's
        // subject into today's goal plan regardless of which profile is active.
        subject: { ...semesterFilter },
      },
      include: {
        subject: {
          select: {
            id: true, name: true, colorHex: true,
            totalClassesHeld: true, totalPresent: true, totalLate: true,
            totalAbsent: true, totalExcused: true, minAttendancePct: true,
            currentPercentage: true,
          },
        },
      },
    }),
    prisma.holiday.findMany({
      where: {
        date: new Date(dateStr),
        semester: { userId: user.id, isCurrent: true },
      },
    }),
  ]);

  if (holidays.length > 0) {
    return Response.json({
      goalPct,
      goalType: settings?.goalType || "maintain",
      goalSetupComplete: settings?.goalSetupComplete ?? false,
      goalEnabled: true,
      todaysPlan: [],
      summary: { mustAttend: 0, canSkip: 0, total: 0 },
    });
  }

  // Build original time lookup for swap endTime resolution
  const originalBySubject = new Map<string, { startTime: string; endTime: string }>();
  for (const s of schedules) {
    originalBySubject.set(s.subject.id, { startTime: s.startTime, endTime: s.endTime });
  }

  // Build mutable schedule list, then apply overrides
  interface ScheduleEntry {
    scheduleId: string;
    subjectId: string;
    startTime: string;
    endTime: string;
    room: string | null;
    subject: typeof schedules[0]["subject"];
    isOverride: boolean;
    overrideType: string | null;
  }

  let entries: ScheduleEntry[] = schedules.map((sched) => ({
    scheduleId: sched.id,
    subjectId: sched.subject.id,
    startTime: sched.startTime,
    endTime: sched.endTime,
    room: sched.room,
    subject: sched.subject,
    isOverride: false,
    overrideType: null,
  }));

  // Apply overrides
  for (const ov of overrides) {
    switch (ov.type) {
      case "cancel":
        entries = entries.filter((e) => e.subjectId !== ov.subjectId);
        break;

      case "reschedule": {
        const idx = entries.findIndex((e) => e.subjectId === ov.subjectId);
        if (idx !== -1 && ov.newTime) {
          const orig = entries[idx];
          const duration = timeToMinutes(orig.endTime) - timeToMinutes(orig.startTime);
          const newEnd = duration > 0 ? minutesToTime(timeToMinutes(ov.newTime) + duration) : orig.endTime;
          entries[idx] = { ...orig, startTime: ov.newTime, endTime: newEnd, isOverride: true, overrideType: "rescheduled" };
        } else if (idx === -1 && ov.subject && ov.newTime) {
          entries.push({
            scheduleId: ov.id,
            subjectId: ov.subjectId,
            startTime: ov.newTime,
            endTime: "",
            room: null,
            subject: ov.subject,
            isOverride: true,
            overrideType: "rescheduled",
          });
        }
        break;
      }

      case "extra":
        if (ov.subject) {
          entries.push({
            scheduleId: ov.id,
            subjectId: ov.subjectId,
            startTime: ov.newTime || "09:00",
            endTime: "",
            room: null,
            subject: ov.subject,
            isOverride: true,
            overrideType: "extra",
          });
        }
        break;

      case "swap": {
        const idx = entries.findIndex((e) => e.subjectId === ov.subjectId);
        if (idx !== -1 && ov.newTime) {
          const swapPartnerOrig = ov.swapSubjectId ? originalBySubject.get(ov.swapSubjectId) : null;
          entries[idx] = {
            ...entries[idx],
            startTime: ov.newTime,
            endTime: swapPartnerOrig?.endTime || entries[idx].endTime,
            isOverride: true,
            overrideType: "swapped",
          };
        }
        break;
      }
    }
  }

  // Sort by new times
  entries.sort((a, b) => a.startTime.localeCompare(b.startTime));

  // Calculate goal priorities
  const todaysPlan: GoalClassPlan[] = [];

  for (const entry of entries) {
    const s = entry.subject;
    const effectivePresent = s.totalPresent + s.totalLate;
    // Determine the goal requirement for this specific subject
    const subjectGoalPct = goalType === "subject" ? s.minAttendancePct : goalPct;

    // goalPct/minAttendancePct can be 0, which would divide by zero below;
    // calculateAttendance guards that boundary (see src/lib/attendance-calc.ts).
    const canSkipForGoal = calculateAttendance({
      totalClasses: s.totalClassesHeld,
      totalPresent: s.totalPresent,
      totalLate: s.totalLate,
      totalAbsent: s.totalAbsent,
      totalExcused: s.totalExcused,
      minRequiredPct: subjectGoalPct,
    }).canSkipCount;

    let priority: "mandatory" | "recommended" | "optional";
    if (canSkipForGoal <= 0) {
      priority = "mandatory";
    } else if (canSkipForGoal <= 2) {
      priority = "recommended";
    } else {
      priority = "optional";
    }

    todaysPlan.push({
      subjectName: s.name,
      colorHex: s.colorHex,
      startTime: entry.startTime,
      endTime: entry.endTime,
      room: entry.room,
      currentPct: s.currentPercentage,
      projectedGoalPct: goalType === "subject" ? s.minAttendancePct : goalPct,
      priority,
      canSkipForGoal: Math.max(0, canSkipForGoal),
      scheduleId: entry.scheduleId,
      subjectId: entry.subjectId,
      isOverride: entry.isOverride,
      overrideType: entry.overrideType,
    });
  }

  const mustAttend = todaysPlan.filter((c) => c.priority === "mandatory").length;
  const canSkip = todaysPlan.filter((c) => c.priority === "optional").length;

  return Response.json({
    goalPct,
    goalType,
    goalSetupComplete: settings?.goalSetupComplete ?? false,
    goalEnabled: true,
    todaysPlan,
    summary: { mustAttend, canSkip, total: todaysPlan.length },
  });
}
