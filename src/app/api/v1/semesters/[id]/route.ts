import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, unauthorizedResponse } from "@/lib/auth";
import { prisma } from "@/lib/db";

// GET — get single semester with full details
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser();
  if (!user) return unauthorizedResponse();

  const semester = await prisma.semester.findFirst({
    where: { id: params.id, userId: user.id },
    include: {
      subjects: {
        include: {
          _count: { select: { attendanceRecords: true } },
        },
      },
      holidays: { orderBy: { date: "asc" } },
      examPeriods: { orderBy: { startDate: "asc" } },
    },
  });

  if (!semester) {
    return NextResponse.json({ error: "Semester not found" }, { status: 404 });
  }

  return NextResponse.json(semester);
}

// PUT — update semester (name, dates) or end it
export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser();
  if (!user) return unauthorizedResponse();

  const body = await req.json();
  const { name, startDate, endDate, isCurrent } = body;

  const semester = await prisma.semester.findFirst({
    where: { id: params.id, userId: user.id },
  });

  if (!semester) {
    return NextResponse.json({ error: "Semester not found" }, { status: 404 });
  }

  const updateData: any = {};
  if (name) updateData.name = name;
  if (startDate) updateData.startDate = new Date(startDate);
  if (endDate) updateData.endDate = new Date(endDate);

  const effectiveStart = updateData.startDate ?? semester.startDate;
  const effectiveEnd = updateData.endDate ?? semester.endDate;
  if ((startDate || endDate) && new Date(effectiveEnd) <= new Date(effectiveStart)) {
    return NextResponse.json({ error: "End date must be after start date" }, { status: 400 });
  }

  // Ending a semester
  if (isCurrent === false) {
    updateData.isCurrent = false;
  }

  // Activating a semester — deactivate others first
  if (isCurrent === true) {
    await prisma.semester.updateMany({
      where: { userId: user.id, isCurrent: true },
      data: { isCurrent: false },
    });
    updateData.isCurrent = true;

    // Keep DegreeProfile.isCurrent in sync with the reverse direction too (switching
    // profiles already re-points the current semester — see profiles/[id]/route.ts).
    // Without this, directly activating a semester that belongs to a different profile
    // than the one currently selected leaves them pointing at different profiles: the
    // switcher shows one profile while the dashboard shows another's data.
    if (semester.degreeProfileId) {
      await prisma.degreeProfile.updateMany({
        where: { userId: user.id, isCurrent: true },
        data: { isCurrent: false },
      });
      await prisma.degreeProfile.update({
        where: { id: semester.degreeProfileId },
        data: { isCurrent: true },
      });
    }
  }

  const updated = await prisma.semester.update({
    where: { id: params.id },
    data: updateData,
  });

  return NextResponse.json(updated);
}

// DELETE — delete semester
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser();
  if (!user) return unauthorizedResponse();

  const semester = await prisma.semester.findFirst({
    where: { id: params.id, userId: user.id },
  });

  if (!semester) {
    return NextResponse.json({ error: "Semester not found" }, { status: 404 });
  }

  await prisma.semester.delete({
    where: { id: params.id },
  });

  return NextResponse.json({ success: true });
}
