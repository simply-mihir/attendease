import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getAuthUser, unauthorizedResponse } from "@/lib/auth";
import { recalcSubjectStats } from "@/lib/subject-stats";

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser();
  if (!user) return unauthorizedResponse();
  const { id } = params;

  const existing = await prisma.attendanceRecord.findFirst({
    where: { id, userId: user.id },
  });
  if (!existing) return Response.json({ error: "Not found" }, { status: 404 });

  const body = await req.json();

  // Unlike POST /api/v1/attendance (markAttendanceSchema), this edit path had no
  // validation at all: an unrecognized or wrongly-cased status (e.g. "PRESENT" — the
  // casing the service worker/widget send elsewhere, see quick-mark/route.ts) silently
  // makes the record invisible to recalcSubjectStats's groupBy below, vanishing from
  // every percentage calculation without any error.
  const VALID_STATUSES = ["present", "absent", "late", "excused", "cancelled", "holiday"];
  if (body.status !== undefined) {
    const normalized = String(body.status).toLowerCase();
    if (!VALID_STATUSES.includes(normalized)) {
      return Response.json({ error: `Invalid status. Must be one of: ${VALID_STATUSES.join(", ")}` }, { status: 400 });
    }
    body.status = normalized;
  }

  // Create audit log
  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: "update",
      entityType: "attendance",
      entityId: id,
      oldValue: JSON.stringify({ status: existing.status }),
      newValue: JSON.stringify({ status: body.status }),
    },
  });

  const record = await prisma.attendanceRecord.update({
    where: { id },
    data: {
      status: body.status,
      notes: body.notes,
      date: body.date ? new Date(body.date) : undefined,
      editedAt: new Date(),
      editedReason: body.editReason || "Manual edit",
    },
  });

  const updatedStats = await recalcSubjectStats(record.subjectId);

  return Response.json({ record, updatedStats });
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser();
  if (!user) return unauthorizedResponse();
  const { id } = params;

  const existing = await prisma.attendanceRecord.findFirst({
    where: { id, userId: user.id },
  });
  if (!existing) return Response.json({ error: "Not found" }, { status: 404 });

  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: "delete",
      entityType: "attendance",
      entityId: id,
      oldValue: JSON.stringify(existing),
    },
  });

  await prisma.attendanceRecord.delete({ where: { id } });
  
  const updatedStats = await recalcSubjectStats(existing.subjectId);

  return Response.json({ success: true, updatedStats });
}
