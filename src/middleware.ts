import { getToken } from "next-auth/jwt";
import { NextRequest, NextResponse } from "next/server";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Public routes — skip auth check
  // /api/v1/auth/register and /api/v1/auth/login are intentionally public here: a new
  // user has no token yet, so without this every registration request was silently
  // redirected to /login (307) instead of reaching the actual handler — the register
  // page's fetch() followed the redirect and got the /login page's HTML back instead of
  // JSON, meaning nobody could create an email/password account on this deployment at all.
  const publicPaths = ["/login", "/register", "/api/auth", "/api/keep-alive", "/api/v1/telegram/connect", "/api/v1/auth/register", "/api/v1/auth/login"];
  if (publicPaths.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  // Check JWT token (lightweight — no DB call)
  // Must match the secret resolution in authOptions.secret (src/lib/auth-options.ts),
  // otherwise a deployment that only sets AUTH_SECRET gets every request treated as
  // unauthenticated here even though NextAuth itself validates the session fine.
  // No hardcoded fallback — see auth-options.ts for why.
  const secret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
  if (!secret) {
    return new NextResponse("Server misconfigured: NEXTAUTH_SECRET is not set.", { status: 500 });
  }
  const token = await getToken({ req, secret });

  // Allow the landing page (/) without auth
  if (pathname === "/") {
    if (token) {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
    return NextResponse.next();
  }

  if (!token && pathname !== "/login") {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (token && (pathname === "/login" || pathname === "/register")) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icons|sw.js|manifest.json|api/keep-alive|api/cron).*)",
  ],
};
