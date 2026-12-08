import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "crm_session";
const PUBLIC_PATHS = ["/login", "/api/health"];

/**
 * Fast, optimistic check: visitors without a session cookie are sent to the login page.
 * The real check (is the session valid, what role does the user have) happens on the
 * server in `requireUser` / `requirePermission`.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
  const hasSession = request.cookies.has(SESSION_COOKIE);

  if (!isPublic && !hasSession) {
    const loginUrl = new URL("/login", request.url);
    if (pathname !== "/") loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt).*)"],
};
