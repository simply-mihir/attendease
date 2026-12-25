import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getAuthUser, unauthorizedResponse } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const user = await getAuthUser();
  if (!user) return unauthorizedResponse();

  let settings = await prisma.notificationSetting.findUnique({ where: { userId: user.id } });
  if (!settings) {
    settings = await prisma.notificationSetting.create({ data: { userId: user.id } });
  }
  
  const dbUser = await prisma.user.findUnique({ where: { id: user.id }, select: { timezone: true } });
  
  return Response.json({ settings: { ...settings, timezone: dbUser?.timezone || "Asia/Kolkata" } });
}

// NotificationSetting's assignable fields — id/userId are deliberately excluded.
// Spreading the raw request body into create/update (as this route previously did)
// let a client's own "userId" key override the server-set user.id via object-spread
// ordering (create: { userId: user.id, ...settingsBody } — a later userId in
// settingsBody wins), reassigning this row to an arbitrary userId. Whitelisting
// matches the sibling endpoint /api/v1/settings/notifications, which already does this.
const VALID_NOTIFICATION_SETTING_FIELDS = [
  "pushEnabled", "emailEnabled", "telegramEnabled",
  "pushDailyBrief", "pushPreClass", "pushDangerAlert", "pushWeeklyReport", "pushDailyReport",
  "emailDailyBrief", "emailPreClass", "emailDangerAlert", "emailWeeklyReport", "emailDailyReport",
  "telegramDailyBrief", "telegramPreClass", "telegramDangerAlert", "telegramWeeklyReport", "telegramDailyReport",
  "dailyBriefHour", "dailyBriefMinute", "dailyReportHour", "dailyReportMinute", "preClassMinutes",
  "quietHoursEnabled", "quietHoursStart", "quietHoursEnd",
  "goalModeEnabled", "goalType", "goalSetupComplete", "goalTargetPct",
  "weeklyReportDay", "dailyBriefTime", "telegramBeforeMinutes",
];

export async function PUT(req: NextRequest) {
  const user = await getAuthUser();
  if (!user) return unauthorizedResponse();
  const body = await req.json();

  const { timezone } = body;

  if (timezone && typeof timezone === "string") {
    try {
      Intl.DateTimeFormat("en-US", { timeZone: timezone });
      await prisma.user.update({
        where: { id: user.id },
        data: { timezone },
      });
    } catch {
      // Invalid timezone — skip silently, matching /api/v1/settings/notifications
    }
  }

  const settingsBody: Record<string, any> = {};
  for (const key of VALID_NOTIFICATION_SETTING_FIELDS) {
    if (key in body) settingsBody[key] = body[key];
  }

  const settings = await prisma.notificationSetting.upsert({
    where: { userId: user.id },
    create: { userId: user.id, ...settingsBody },
    update: settingsBody,
  });
  return Response.json({ settings, timezone });
}
