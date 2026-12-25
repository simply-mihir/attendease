import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getAuthUser, unauthorizedResponse } from "@/lib/auth";
import { bulkAttendanceSchema } from "@/lib/validations/subject";
import { notifyUserModification } from "@/lib/attendance-notifier";
import { recalcSubjectStats } from "@/lib/subject-stats";

export async function POST(req: NextRequest) {
  const user = await getAuthUser();
  if (!user) return unauthorizedResponse();

  try {
    const body = await req.json();
    const parsed = bulkAttendanceSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: parsed.error.errors[0].message }, { status: 400 });
    }

    const { date, records: recs } = parsed.data;
    const results = [];
    // Track only subjects that actually passed the ownership check below — previously
    // `subjectIds` was rebuilt from the raw, unverified request body, so a subjectId the
    // user doesn't own (skipped via `continue`) still triggered an unauthorized stats
    // recalculation/write against another user's Subject row.
    const verifiedSubjectIds = new Set<string>();

    for (const rec of recs) {
      const subject = await prisma.subject.findFirst({
        where: { id: rec.subjectId, userId: user.id },
      });
      if (!subject) continue;

      // scheduleId is a real FK to Schedule ("" is never valid), so a schedule-less record
      // must store null — but Prisma's generated compound-unique input for
      // subjectId_userId_date_scheduleId requires a plain string (rejects null even though
      // the column is nullable), so upsert()'s shortcut only works when scheduleId is
      // present. See the same fix/comment in ../route.ts for why this matters: using ""
      // in the lookup instead of null meant it could never find its own previously-created
      // row, silently inserting a duplicate on every re-submit instead of updating.
      let record;
      if (rec.scheduleId) {
        record = await prisma.attendanceRecord.upsert({
          where: {
            subjectId_userId_date_scheduleId: {
              subjectId: rec.subjectId,
              userId: user.id,
              date: new Date(date),
              scheduleId: rec.scheduleId,
            },
          },
          create: {
            subjectId: rec.subjectId,
            userId: user.id,
            scheduleId: rec.scheduleId,
            date: new Date(date),
            status: rec.status,
            source: "bulk",
          },
          update: {
            status: rec.status,
            editedAt: new Date(),
          },
        });
      } else {
        const existing = await prisma.attendanceRecord.findFirst({
          where: { subjectId: rec.subjectId, userId: user.id, date: new Date(date), scheduleId: null },
        });
        record = existing
          ? await prisma.attendanceRecord.update({
              where: { id: existing.id },
              data: { status: rec.status, editedAt: new Date() },
            })
          : await prisma.attendanceRecord.create({
              data: { subjectId: rec.subjectId, userId: user.id, scheduleId: null, date: new Date(date), status: rec.status, source: "bulk" },
            });
      }
      results.push(record);
      verifiedSubjectIds.add(rec.subjectId);
    }

    // Recalc stats for affected (ownership-verified) subjects only, using the same shared
    // helper the main /api/v1/attendance route uses (handles weight, excused/cancelled,
    // and streak consistently instead of a second hand-rolled implementation here).
    for (const sid of verifiedSubjectIds) {
      await recalcSubjectStats(sid);
    }
    const subjectIds = [...verifiedSubjectIds];

    notifyUserModification(user.id, "Bulk Attendance Saved", `Successfully recorded ${results.length} attendance updates across ${subjectIds.length} subjects.`).catch(console.error);
    return Response.json({ records: results, count: results.length }, { status: 201 });
  } catch (error) {
    console.error("Bulk attendance error:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
