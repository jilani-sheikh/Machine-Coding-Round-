import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { User } from "@/lib/models";
import { AUTH_COOKIE_NAME, verifyAuthToken } from "@/lib/jwt";

/**
 * Extracts and verifies the authenticated user from request cookies.
 */
export async function getAuthUser(request) {
  let token = request?.cookies?.get?.(AUTH_COOKIE_NAME)?.value;
  if (!token) {
    const cookieStore = await cookies();
    token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  }
  if (!token) return null;
  return verifyAuthToken(token);
}

/**
 * Enforces authentication and optional role-based authorization on API Route Handlers.
 */
export async function requireAuth(request, allowedRoles) {
  const user = await getAuthUser(request);
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "Unauthorized. Please log in." },
        { status: 401 }
      ),
    };
  }

  if (
    Array.isArray(allowedRoles) &&
    allowedRoles.length > 0 &&
    !allowedRoles.includes(user.role)
  ) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "Forbidden. You do not have access to this resource." },
        { status: 403 }
      ),
    };
  }

  return { user, errorResponse: null };
}

/**
 * Creates or updates a User account linked to a Student or Faculty profile.
 */
export async function provisionUserAccount({
  name,
  email,
  role,
  profileId = null,
  defaultPassword,
}) {
  await connectDB();
  const normalizedEmail = String(email).trim().toLowerCase();

  let existingUser = null;
  if (profileId) {
    existingUser = await User.findOne({ profileId, role });
  }
  if (!existingUser) {
    existingUser = await User.findOne({ email: normalizedEmail });
  }

  if (existingUser) {
    existingUser.name = name;
    existingUser.email = normalizedEmail;
    existingUser.role = role;
    if (profileId) existingUser.profileId = profileId;
    await existingUser.save();
    return { user: existingUser, created: false };
  }

  const passwordHash = await bcrypt.hash(defaultPassword, 10);
  const createdUser = await User.create({
    name,
    email: normalizedEmail,
    passwordHash,
    role,
    profileId,
  });

  return { user: createdUser, created: true };
}

/**
 * Returns cookie options compatible with both HTTPS production and local HTTP testing.
 */
export function buildAuthCookieOptions(request) {
  const forwardedProto = request?.headers?.get?.("x-forwarded-proto");
  const isHttps =
    forwardedProto === "https" || request?.nextUrl?.protocol === "https:";

  return {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
    secure: process.env.NODE_ENV === "production" && isHttps,
  };
}
