import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getAuthUser, unauthorizedResponse } from "@/lib/auth";
import { updateScheduleSchema } from "@/lib/validations/subject";

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser();
  if (!user) return unauthorizedResponse();
  const { id } = params;

  const existing = await prisma.schedule.findFirst({ where: { id, userId: user.id } });
  if (!existing) return Response.json({ error: "Not found" }, { status: 404 });

  const body = await req.json();
  const parsed = updateScheduleSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.errors[0].message }, { status: 400 });
  }

  const schedule = await prisma.schedule.update({
    where: { id },
    data: parsed.data,
  });

  return Response.json({ schedule });
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser();
  if (!user) return unauthorizedResponse();
  const { id } = params;

  const existing = await prisma.schedule.findFirst({ where: { id, userId: user.id } });
  if (!existing) return Response.json({ error: "Not found" }, { status: 404 });

  await prisma.schedule.delete({ where: { id } });
  return Response.json({ success: true });
}
