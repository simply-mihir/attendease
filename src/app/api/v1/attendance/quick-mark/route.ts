import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUserTimezone, getUserToday } from "@/lib/timezone";
import { notifyAttendanceMarked, notifyAttendanceFailed } from "@/lib/attendance-notifier";
import { generateQuickMarkToken } from "@/lib/quick-mark-token";
import { recalcSubjectStats } from "@/lib/subject-stats";

// Verify the quick-mark token (timezone-aware).
// Delegates to generateQuickMarkToken so the secret-resolution logic (which must match
// authOptions.secret's fallback chain) lives in exactly one place.
function verifyQuickMarkToken(
  userId: string,
  scheduleId: string,
  token: string,
  dateStr: string
): boolean {
  const expected = generateQuickMarkToken(userId, scheduleId, dateStr);
  return token === expected;
}

export async function POST(req: NextRequest) {
  try {
    const { scheduleId, status, userId, token } = await req.json();

    if (!scheduleId || !status || !userId || !token) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    if (!["PRESENT", "ABSENT", "LATE", "EXCUSED", "CANCELLED"].includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }
    // The service worker (public/sw.js) sends uppercase action statuses, but every other
    // part of the app (AttendanceRecord.status, recalcSubjectStats, streak calc) uses the
    // lowercase convention (e.g. z.enum(["present","absent",...]) in validations/subject.ts).
    // Storing the raw uppercase value here made quick-marked records invisible to stats/streak
    // recalculation elsewhere, and caused the hand-rolled recalculation below to zero out a
    // subject's historical totals. Normalize to the canonical lowercase form before persisting.
    const normalizedStatus = status.toLowerCase();

    // Get user's timezone for correct date handling
    const tz = await getUserTimezone(userId);
    const { dateStr } = getUserToday(tz);
    // AttendanceRecord.date is @db.Date — use midnight UTC of local date
    const todayDateForQuery = new Date(dateStr);

    // Verify token (prevents unauthorized marking)
    if (!verifyQuickMarkToken(userId, scheduleId, token, dateStr)) {
      await notifyAttendanceFailed(userId, "Quick Mark", "Invalid or expired authorization token.");
      return NextResponse.json({ error: "Invalid token" }, { status: 403 });
    }

    // Verify schedule belongs to user
    const schedule = await prisma.schedule.findFirst({
      where: {
        id: scheduleId,
        subject: { userId },
      },
      include: { subject: true },
    });

    if (!schedule) {
      await notifyAttendanceFailed(userId, "Unknown Schedule", "Schedule not found or you don't have permission.");
      return NextResponse.json({ error: "Schedule not found" }, { status: 404 });
    }

    // Check if already marked today (exact date match for @db.Date)
    const existing = await prisma.attendanceRecord.findFirst({
      where: {
        subjectId: schedule.subjectId,
        userId: userId,
        date: todayDateForQuery,
      },
    });

    if (existing) {
      await prisma.attendanceRecord.update({
        where: { id: existing.id },
        data: { status: normalizedStatus },
      });
    } else {
      await prisma.attendanceRecord.create({
        data: {
          subjectId: schedule.subjectId,
          userId: userId,
          date: todayDateForQuery,
          status: normalizedStatus,
        },
      });
    }

    // Recalculate subject stats/streak using the same shared helper the main
    // /api/v1/attendance route uses, so quick-marked records are accounted for
    // consistently (weight, excused/cancelled handling, streak) instead of a
    // second hand-rolled (and previously case-mismatched) implementation here.
    await recalcSubjectStats(schedule.subjectId);

    await notifyAttendanceMarked(userId, schedule.subject.name, normalizedStatus, dateStr);

    return NextResponse.json({
      success: true,
      subjectName: schedule.subject.name,
      status: normalizedStatus,
    });
  } catch (error: any) {
    console.error("[Quick-Mark] Error:", error);
    try {
      const { userId } = await req.clone().json();
      if (userId) await notifyAttendanceFailed(userId, "Unknown Subject", error?.message || "Internal server error during quick marking.");
    } catch (_) {}
    return NextResponse.json({ error: "Failed to mark attendance" }, { status: 500 });
  }
}
