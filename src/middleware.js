import { NextResponse } from "next/server";
import {
  AUTH_COOKIE_NAME,
  ROLE_HOME_PATHS,
  verifyAuthToken,
} from "@/lib/jwt";

function isAdminRoute(pathname) {
  return (
    pathname === "/" ||
    pathname === "/students" ||
    pathname.startsWith("/students/") ||
    pathname === "/faculty" ||
    pathname.startsWith("/faculty/") ||
    pathname === "/courses" ||
    pathname.startsWith("/courses/") ||
    pathname === "/attendance" ||
    pathname.startsWith("/attendance/") ||
    pathname === "/complaints" ||
    pathname.startsWith("/complaints/")
  );
}

function isFacultyRoute(pathname) {
  return (
    pathname === "/faculty-portal" || pathname.startsWith("/faculty-portal/")
  );
}

function isStudentRoute(pathname) {
  return pathname === "/student" || pathname.startsWith("/student/");
}

export async function middleware(request) {
  const { pathname } = request.nextUrl;

  // Allow API endpoints to handle their own 401/403 JSON responses via requireAuth
  if (pathname.startsWith("/api/")) {
    return NextResponse.next();
  }

  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const user = token ? await verifyAuthToken(token) : null;

  if (pathname === "/login") {
    if (user) {
      const home = ROLE_HOME_PATHS[user.role] || "/";
      return NextResponse.redirect(new URL(home, request.url));
    }
    return NextResponse.next();
  }

  const requiresAuth =
    isAdminRoute(pathname) ||
    isFacultyRoute(pathname) ||
    isStudentRoute(pathname);

  if (!requiresAuth) {
    return NextResponse.next();
  }

  if (!user) {
    const loginUrl = new URL("/login", request.url);
    const response = NextResponse.redirect(loginUrl);
    if (token) {
      response.cookies.delete(AUTH_COOKIE_NAME);
    }
    return response;
  }

  const roleHome = ROLE_HOME_PATHS[user.role] || "/login";

  if (user.role === "admin" && !isAdminRoute(pathname)) {
    return NextResponse.redirect(new URL(roleHome, request.url));
  }

  if (user.role === "faculty" && !isFacultyRoute(pathname)) {
    return NextResponse.redirect(new URL(roleHome, request.url));
  }

  if (user.role === "student" && !isStudentRoute(pathname)) {
    return NextResponse.redirect(new URL(roleHome, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
