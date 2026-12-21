import { NextResponse, type NextRequest } from "next/server";

const COOKIE_NAMES = ["authjs.session-token", "__Secure-authjs.session-token"];

/**
 * Optimistic auth gate: bounces visitors without a session cookie to /login.
 * The real session check happens server-side in each layout and API route.
 */
export function proxy(req: NextRequest) {
  const hasSession = COOKIE_NAMES.some((n) => req.cookies.has(n) || req.cookies.has(`${n}.0`));
  if (!hasSession) {
    const url = new URL("/login", req.url);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/roadmap/:path*", "/resume/:path*", "/interviews/:path*", "/applications/:path*", "/community/:path*", "/settings/:path*", "/onboarding/:path*"],
};
