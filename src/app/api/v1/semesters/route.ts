import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, unauthorizedResponse } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { migrateExistingSubjects, linkOrphanSemestersToProfile } from "@/lib/semester-migration";

// GET — list semesters for the user. If the user has any degree profiles, scope the
// list to the currently-active one (profiles are opt-in and additive — a user with
// none sees every semester, unfiltered, same as before this feature existed).
export async function GET() {
  const user = await getAuthUser();
  if (!user) return unauthorizedResponse();

  // Auto-migrate existing subjects if needed
  await migrateExistingSubjects(user.id);
  await linkOrphanSemestersToProfile(user.id);

  const currentProfile = await prisma.degreeProfile.findFirst({
    where: { userId: user.id, isCurrent: true },
  });

  const semesters = await prisma.semester.findMany({
    where: {
      userId: user.id,
      ...(currentProfile ? { degreeProfileId: currentProfile.id } : {}),
    },
    include: {
      subjects: { select: { id: true, name: true } },
      _count: { select: { subjects: true, holidays: true, examPeriods: true } },
    },
    orderBy: { startDate: "desc" },
  });

  return NextResponse.json(semesters);
}

// POST — create a new semester, linked to the user's current degree profile (if they
// use that feature) so it stays visible to profile-scoped views going forward.
export async function POST(req: NextRequest) {
  const user = await getAuthUser();
  if (!user) return unauthorizedResponse();

  const { name, startDate, endDate } = await req.json();

  if (!name || !startDate || !endDate) {
    return NextResponse.json({ error: "Name, start date, and end date are required" }, { status: 400 });
  }

  if (new Date(endDate) <= new Date(startDate)) {
    return NextResponse.json({ error: "End date must be after start date" }, { status: 400 });
  }

  const currentProfile = await prisma.degreeProfile.findFirst({
    where: { userId: user.id, isCurrent: true },
  });

  // Deactivate any currently active semester
  await prisma.semester.updateMany({
    where: { userId: user.id, isCurrent: true },
    data: { isCurrent: false },
  });

  const semester = await prisma.semester.create({
    data: {
      userId: user.id,
      name,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      isCurrent: true,
      degreeProfileId: currentProfile?.id,
    },
  });

  return NextResponse.json(semester, { status: 201 });
}
