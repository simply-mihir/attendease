import { prisma } from "@/lib/db";

interface UpsertAttendanceInput {
  subjectId: string;
  userId: string;
  date: Date;
  scheduleId: string | null;
  status: string;
  source?: string;
  notes?: string | null;
  weight?: number;
  editedReason?: string;
}

/**
 * Upserts an AttendanceRecord, correctly handling scheduleId: null (no scheduled class
 * for this subject today — an "extra" class, or a manual mark with no matching
 * schedule).
 *
 * Prisma's compound-unique shortcut (subjectId_userId_date_scheduleId) requires a plain
 * string for scheduleId even though the column itself is nullable, so it can only be
 * used when scheduleId is a real id. The null case instead has to find-then-write, which
 * has a narrow race: Postgres allows multiple rows with the same (subjectId, userId,
 * date) when scheduleId is NULL, since a standard unique index treats every NULL as
 * distinct from every other NULL. Two near-simultaneous calls (double-tap, a retried
 * request) could each pass the findFirst check before either create() lands, producing
 * a duplicate record.
 *
 * Closing this at the schema level needs a migration (a partial unique index scoped to
 * "WHERE scheduleId IS NULL", or NULLS NOT DISTINCT on Postgres 15+) — not safe to apply
 * blind without a working DB connection to verify it against. Running the find+write
 * inside a SERIALIZABLE transaction instead makes Postgres itself detect the conflict:
 * under that isolation level, if two transactions' reads and writes would interleave in
 * a way that couldn't happen if they'd run one-at-a-time, Postgres aborts the loser with
 * a serialization failure (Prisma surfaces this as error code P2034) rather than letting
 * it commit a duplicate. We retry on that specific error — by the retry, the winner's
 * row already exists, so the retried findFirst sees it and updates instead of creating.
 */
export async function upsertAttendanceRecord(input: UpsertAttendanceInput) {
  const { subjectId, userId, date, scheduleId, status, source, notes, weight, editedReason } = input;

  if (scheduleId) {
    return prisma.attendanceRecord.upsert({
      where: { subjectId_userId_date_scheduleId: { subjectId, userId, date, scheduleId } },
      create: { subjectId, userId, date, scheduleId, status, source, notes, weight },
      update: { status, notes, weight, editedAt: new Date(), editedReason: editedReason ?? "Updated" },
    });
  }

  const MAX_ATTEMPTS = 3;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      return await prisma.$transaction(
        async (tx) => {
          const existing = await tx.attendanceRecord.findFirst({
            where: { subjectId, userId, date, scheduleId: null },
          });
          if (existing) {
            return tx.attendanceRecord.update({
              where: { id: existing.id },
              data: { status, notes, weight, editedAt: new Date(), editedReason: editedReason ?? "Updated" },
            });
          }
          return tx.attendanceRecord.create({
            data: { subjectId, userId, date, scheduleId: null, status, source, notes, weight },
          });
        },
        { isolationLevel: "Serializable" }
      );
    } catch (err: any) {
      // P2034: "Transaction failed due to a write conflict or a deadlock. Please retry
      // your transaction" — Prisma's documented code for exactly this scenario.
      if (err?.code === "P2034" && attempt < MAX_ATTEMPTS) continue;
      throw err;
    }
  }
  // Unreachable — the loop always returns or throws — but keeps the return type honest.
  throw new Error("upsertAttendanceRecord: exhausted retries");
}
