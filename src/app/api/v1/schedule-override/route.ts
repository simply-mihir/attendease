import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAuthUser, unauthorizedResponse } from "@/lib/auth";
import { parseScheduleMessage } from "@/lib/schedule-parser";
import { notifyUserModification } from "@/lib/attendance-notifier";

// POST — parse user message and create override, OR accept explicit manual override
export async function POST(req: NextRequest) {
  const user = await getAuthUser();
  if (!user) return unauthorizedResponse();
  const userId = user.id;

  const body = await req.json();

  try {
    // If no "message", assume it's a manual override creation
    if (!body.message) {
      const { createOverrideSchema } = await import("@/lib/validations/subject");
      const parsedManual = createOverrideSchema.safeParse(body);
      
      if (!parsedManual.success) {
        return NextResponse.json({ error: parsedManual.error.errors[0].message }, { status: 400 });
      }

      // Verify the subject belongs to this user — otherwise a client could create an
      // override referencing another user's subjectId, leaking that subject's name/code
      // into this user's own GET /api/v1/schedule-override list via `include: { subject }`.
      const ownedSubject = await prisma.subject.findFirst({
        where: { id: parsedManual.data.subjectId, userId },
      });
      if (!ownedSubject) {
        return NextResponse.json({ error: "Subject not found" }, { status: 404 });
      }

      const override = await prisma.scheduleOverride.create({
        data: {
          userId: userId,
          date: new Date(parsedManual.data.date),
          subjectId: parsedManual.data.subjectId,
          type: parsedManual.data.type,
          originalTime: parsedManual.data.originalTime,
          newTime: parsedManual.data.newTime,
          note: parsedManual.data.note,
          weight: parsedManual.data.weight,
        },
      });

      notifyUserModification(userId, "Schedule Modified", `Manual override (${parsedManual.data.type}) applied.`).catch(console.error);
      return NextResponse.json({ success: true, override });
    }

    const { message } = body;
    if (typeof message !== "string") {
      return NextResponse.json({ error: "Message must be a string" }, { status: 400 });
    }

    // Get user's subjects for matching
    const subjects = await prisma.subject.findMany({
      where: {
        user: { id: userId },
      },
      include: {
        schedules: true,
      },
    });

    // Parse the message
    const parsed = parseScheduleMessage(message, subjects as any);

    if (!parsed.success) {
      return NextResponse.json({
        success: false,
        reply: parsed.error,
        suggestions: parsed.suggestions || [],
      });
    }

    // Create the override(s)
    if (parsed.type === "swap") {
      // Create two overrides for a swap
      await prisma.$transaction([
        prisma.scheduleOverride.create({
          data: {
            userId: userId,
            date: parsed.date,
            subjectId: parsed.subjectId,
            type: "swap",
            originalTime: parsed.originalTime,
            newTime: parsed.newTime,
            swapSubjectId: parsed.swapSubjectId,
            note: message,
          },
        }),
        prisma.scheduleOverride.create({
          data: {
            userId: userId,
            date: parsed.date,
            subjectId: parsed.swapSubjectId!,
            type: "swap",
            originalTime: parsed.newTime,
            newTime: parsed.originalTime,
            swapSubjectId: parsed.subjectId,
            note: message,
          },
        }),
      ]);
    } else {
      await prisma.scheduleOverride.create({
        data: {
          userId: userId,
          date: parsed.date,
          subjectId: parsed.subjectId,
          type: parsed.type,
          originalTime: parsed.originalTime,
          newTime: parsed.newTime,
          note: message,
        },
      });
    }

    notifyUserModification(userId, "Schedule Modified", `Override applied: ${parsed.confirmMessage}`).catch(console.error);
    return NextResponse.json({
      success: true,
      reply: parsed.confirmMessage,
      override: parsed,
    });
  } catch (error) {
    console.error("Schedule override error:", error);
    return NextResponse.json({ error: "Failed to update schedule" }, { status: 500 });
  }
}

// GET — fetch overrides for a date range
export async function GET(req: NextRequest) {
  const user = await getAuthUser();
  if (!user) return unauthorizedResponse();
  const userId = user.id;

  const { searchParams } = new URL(req.url);
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");
  const subjectId = searchParams.get("subjectId");
  const future = searchParams.get("future") === "true";

  let dateFilter: any = undefined;
  if (startDate && endDate) {
    dateFilter = {
      gte: new Date(startDate),
      lte: new Date(endDate),
    };
  } else if (future) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    dateFilter = { gte: today };
  }

  const overrides = await prisma.scheduleOverride.findMany({
    where: {
      userId: userId,
      ...(subjectId ? { subjectId } : {}),
      ...(dateFilter ? { date: dateFilter } : {}),
    },
    include: {
      subject: { select: { id: true, name: true, code: true } },
      swapSubject: { select: { id: true, name: true, code: true } },
    },
    orderBy: { date: "asc" },
  });

  return NextResponse.json({ overrides });
}
