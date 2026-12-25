import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getAuthUser, unauthorizedResponse } from "@/lib/auth";
import { simulateSkip, simulateAttend, calculateAttendance } from "@/lib/attendance-calc";

export async function POST(req: NextRequest) {
  const user = await getAuthUser();
  if (!user) return unauthorizedResponse();

  const body = await req.json();
  const { subjectId, scenario, count } = body;

  if (!subjectId || !scenario || !count) {
    return Response.json({ error: "Missing subjectId, scenario, or count" }, { status: 400 });
  }

  const subject = await prisma.subject.findFirst({
    where: { id: subjectId, userId: user.id },
  });
  if (!subject) return Response.json({ error: "Subject not found" }, { status: 404 });

  const stats = {
    totalClasses: subject.totalClassesHeld,
    totalPresent: subject.totalPresent,
    totalLate: subject.totalLate,
    totalAbsent: subject.totalAbsent,
    totalExcused: subject.totalExcused,
    minRequiredPct: subject.minAttendancePct,
  };

  const current = calculateAttendance(stats);
  const result =
    scenario === "skip"
      ? simulateSkip(stats, count)
      : simulateAttend(stats, count);

  // Recalc can-skip and must-attend for the new scenario via calculateAttendance,
  // which guards the 0%/100% minRequiredPct boundary (division by zero) — this route
  // used to reimplement the same formula inline without that guard.
  const newStats = {
    totalClasses: stats.totalClasses + count,
    totalPresent: scenario === "skip" ? stats.totalPresent : stats.totalPresent + count,
    totalLate: stats.totalLate,
    totalAbsent: stats.totalAbsent,
    totalExcused: stats.totalExcused,
    minRequiredPct: stats.minRequiredPct,
  };
  const newResult = calculateAttendance(newStats);

  return Response.json({
    currentPct: current.currentPercentage,
    currentStatus: current.statusColor,
    simulatedPct: result.newPercentage,
    newStatus: result.newStatus,
    safe: result.safe,
    newCanSkip: newResult.canSkipCount,
    newMustAttend: newResult.mustAttendCount,
  });
}
