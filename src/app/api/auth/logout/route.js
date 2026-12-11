import { NextResponse } from "next/server";
import { AUTH_COOKIE_NAME } from "@/lib/jwt";
import { buildAuthCookieOptions } from "@/lib/auth";

export async function POST(request) {
  const response = NextResponse.json({ message: "Signed out successfully." });
  response.cookies.set(AUTH_COOKIE_NAME, "", {
    ...buildAuthCookieOptions(request),
    maxAge: 0,
  });
  return response;
}
