import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getAuthUser, unauthorizedResponse, verifyPassword } from "@/lib/auth";
import { deleteAccountSchema } from "@/lib/validations/auth";

// GET — whether this account has a password set (OAuth-only accounts don't), so the
// frontend knows whether to ask for one before deleting.
export async function GET() {
  const user = await getAuthUser();
  if (!user) return unauthorizedResponse();

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { passwordHash: true },
  });

  return Response.json({ hasPassword: !!dbUser?.passwordHash });
}

// DELETE — permanently deletes the account and everything tied to it. Every relation on
// User cascades on delete (see prisma/schema.prisma), so a single prisma.user.delete()
// cleans up subjects, semesters, schedules, attendance records, reminders, push
// subscriptions, friend-group memberships, OAuth accounts/sessions, etc. in one go.
export async function DELETE(req: NextRequest) {
  const user = await getAuthUser();
  if (!user) return unauthorizedResponse();

  try {
    const body = await req.json().catch(() => ({}));
    const parsed = deleteAccountSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: parsed.error.errors[0].message }, { status: 400 });
    }

    const { confirmEmail, password } = parsed.data;

    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { email: true, passwordHash: true },
    });
    if (!dbUser) return Response.json({ error: "Account not found" }, { status: 404 });

    if (!dbUser.email || confirmEmail.trim().toLowerCase() !== dbUser.email.toLowerCase()) {
      return Response.json({ error: "Email confirmation does not match your account email" }, { status: 400 });
    }

    if (dbUser.passwordHash) {
      if (!password) {
        return Response.json({ error: "Password is required to delete this account" }, { status: 400 });
      }
      const valid = await verifyPassword(password, dbUser.passwordHash);
      if (!valid) {
        return Response.json({ error: "Incorrect password" }, { status: 400 });
      }
    }

    await prisma.user.delete({ where: { id: user.id } });

    return Response.json({ success: true });
  } catch (error) {
    console.error("[Delete Account] Error:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
