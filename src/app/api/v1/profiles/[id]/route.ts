import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAuthUser, unauthorizedResponse } from "@/lib/auth";

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser();
  if (!user) return unauthorizedResponse();
  const { id } = params;

  const existing = await prisma.degreeProfile.findFirst({ where: { id, userId: user.id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json();

  if (body.isCurrent) {
    await prisma.degreeProfile.updateMany({
      where: { userId: user.id, isCurrent: true },
      data: { isCurrent: false },
    });

    // Switching the current profile must also switch which Semester is "current" —
    // every data route (dashboard, subjects, analytics, etc.) picks its active semester
    // via Semester.isCurrent alone, with no awareness of degreeProfileId. Without this,
    // switching back to a profile left the dashboard showing whichever semester had been
    // marked current most recently (e.g. from creating a different profile), regardless
    // of which profile the user just switched to. Mirrors what POST /profiles already
    // does when creating a profile with an initial semester.
    await prisma.semester.updateMany({
      where: { userId: user.id, isCurrent: true },
      data: { isCurrent: false },
    });
    const targetSemester = await prisma.semester.findFirst({
      where: { userId: user.id, degreeProfileId: id },
      orderBy: { createdAt: "desc" },
    });
    if (targetSemester) {
      await prisma.semester.update({ where: { id: targetSemester.id }, data: { isCurrent: true } });
    }
  }

  const profile = await prisma.degreeProfile.update({
    where: { id },
    data: {
      name: body.name !== undefined ? body.name : existing.name,
      degreeType: body.degreeType !== undefined ? body.degreeType : existing.degreeType,
      institution: body.institution !== undefined ? body.institution : existing.institution,
      isCurrent: body.isCurrent !== undefined ? body.isCurrent : existing.isCurrent,
    },
  });

  return NextResponse.json({ profile });
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser();
  if (!user) return unauthorizedResponse();
  const { id } = params;

  const existing = await prisma.degreeProfile.findFirst({ where: { id, userId: user.id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.degreeProfile.delete({ where: { id } });

  // Ensure at least one current profile exists
  const remaining = await prisma.degreeProfile.findFirst({ where: { userId: user.id } });
  if (remaining && !remaining.isCurrent) {
    await prisma.degreeProfile.update({ where: { id: remaining.id }, data: { isCurrent: true } });

    // Same fix as PUT above: promoting a profile to current must also re-point which
    // Semester is current, since that's the only thing dashboard/subjects/etc. actually
    // key off of.
    await prisma.semester.updateMany({
      where: { userId: user.id, isCurrent: true },
      data: { isCurrent: false },
    });
    const targetSemester = await prisma.semester.findFirst({
      where: { userId: user.id, degreeProfileId: remaining.id },
      orderBy: { createdAt: "desc" },
    });
    if (targetSemester) {
      await prisma.semester.update({ where: { id: targetSemester.id }, data: { isCurrent: true } });
    }
  }

  return NextResponse.json({ success: true });
}
