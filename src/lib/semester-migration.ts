import { prisma } from "@/lib/db";

export async function migrateExistingSubjects(userId: string) {
  const existingSemesters = await prisma.semester.count({ where: { userId } });
  if (existingSemesters > 0) return; // already migrated

  const subjectsWithoutSemester = await prisma.subject.findMany({
    where: { userId, semesterId: null },
  });
  if (subjectsWithoutSemester.length === 0) return;

  // Create a default semester
  const semester = await prisma.semester.create({
    data: {
      userId,
      name: "Current Semester",
      startDate: new Date(new Date().getFullYear(), 0, 1),
      endDate: new Date(new Date().getFullYear(), 11, 31),
      isCurrent: true,
    },
  });

  // Assign all orphan subjects to this semester
  await prisma.subject.updateMany({
    where: { userId, semesterId: null },
    data: { semesterId: semester.id },
  });
}

/**
 * DegreeProfiles are a purely opt-in, additive feature (a user only gets one by
 * explicitly adding one) — every semester created before that point has
 * degreeProfileId: null. Once a user has at least one profile, those pre-existing
 * semesters need to belong to *some* profile for per-profile isolation (semester
 * creation, the semester list, and the dashboard's "current semester" lookup) to work
 * correctly; otherwise they're invisible to every profile-scoped view. Link them to the
 * EARLIEST-created profile, since that's the one that existed when they were created —
 * not whichever profile happens to be "current" right now, which could be a profile
 * added later and have no relationship to this old data.
 */
export async function linkOrphanSemestersToProfile(userId: string) {
  const firstProfile = await prisma.degreeProfile.findFirst({
    where: { userId },
    orderBy: { createdAt: "asc" },
  });
  if (!firstProfile) return; // user has never used profiles — nothing to do

  await prisma.semester.updateMany({
    where: { userId, degreeProfileId: null },
    data: { degreeProfileId: firstProfile.id },
  });
}

/**
 * Picks which of a profile's semesters should become the user's single, global
 * "current" semester when switching to that profile (used by profiles/[id]'s PUT and
 * DELETE handlers). Semester.isCurrent is global across all of a user's semesters —
 * not scoped per profile — because every consumer (dashboard, subjects, analytics,
 * cron notifications, the chatbot, …) already queries it that way; making it
 * per-profile would mean updating well over a dozen call sites and isn't needed for
 * the common case of one active semester per profile.
 *
 * Prefers whichever semester's date range actually contains today, since that's the
 * semester that's "current" by its own definition; falls back to the most recently
 * started one if none match (e.g. the profile's semester hasn't started yet, or has
 * already ended). This is deliberately NOT "most recently created" — for a profile
 * with semester history (an old one plus a current one), picking by creation order
 * would reactivate whichever was added to the database last, not whichever is
 * actually the active one by date.
 */
export async function pickSemesterToActivate(userId: string, degreeProfileId: string) {
  const now = new Date();
  const byDateRange = await prisma.semester.findFirst({
    where: { userId, degreeProfileId, startDate: { lte: now }, endDate: { gte: now } },
    orderBy: { startDate: "desc" },
  });
  if (byDateRange) return byDateRange;

  return prisma.semester.findFirst({
    where: { userId, degreeProfileId },
    orderBy: { startDate: "desc" },
  });
}

/**
 * The subject/schedule-filtering half of "what's the user's active semester", shared
 * across every route that lists subjects/schedules/overrides (dashboard, forecast,
 * goal-plan, skip-optimizer, …). Several of these never filtered by semester at all,
 * which quietly mixed every semester — and now every degree profile — into one view;
 * this is the single place that logic should live so it can't drift between routes.
 *
 * Returns the active Semester row (or null) plus a `filter` object to spread into a
 * Subject where-clause (top-level or via a `subject: { ...filter }` relation):
 * - an active semester exists → { semesterId: <id> }
 * - none exists, but the user has degree profiles (so "none" means the current
 *   profile just doesn't have one yet, not that profiles aren't in use) → a filter
 *   that matches no real semester, so nothing cross-profile leaks through
 * - none exists and the user has never used profiles → {} (unfiltered — matches
 *   every pre-profile route's original "show everything" behavior)
 */
export async function getActiveSemesterFilter(userId: string) {
  const activeSemester = await prisma.semester.findFirst({ where: { userId, isCurrent: true } });
  if (activeSemester) return { activeSemester, filter: { semesterId: activeSemester.id } as Record<string, any> };

  const hasProfiles = (await prisma.degreeProfile.count({ where: { userId } })) > 0;
  return {
    activeSemester: null,
    filter: (hasProfiles ? { semesterId: "__no_active_semester__" } : {}) as Record<string, any>,
  };
}
