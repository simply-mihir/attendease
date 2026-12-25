import crypto from "crypto";

// Must match the secret resolution in authOptions.secret (src/lib/auth-options.ts).
// No hardcoded fallback — this source is readable by anyone, so a secret baked into
// it isn't a secret; it would let anyone forge a valid quick-mark token for any
// user/schedule/date. Fail loudly instead of signing with a known key.
function getSecret(): string {
  const s = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
  if (!s) throw new Error("NEXTAUTH_SECRET (or AUTH_SECRET) must be set — refusing to sign quick-mark tokens with a secret baked into the source code.");
  return s;
}

export function generateQuickMarkToken(
  userId: string,
  scheduleId: string,
  dateStr: string
): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update(`${userId}:${scheduleId}:${dateStr}`)
    .digest("hex")
    .substring(0, 32);
}
