import { SignJWT, jwtVerify } from "jose";

export const AUTH_COOKIE_NAME = "auth_token";

export const ROLE_HOME_PATHS = {
  admin: "/",
  faculty: "/faculty-portal",
  student: "/student",
};

function getJwtSecret() {
  const secret =
    process.env.JWT_SECRET ||
    "campuscore-college-management-dev-jwt-secret-2026";
  return new TextEncoder().encode(secret);
}

/**
 * Signs a JWT payload for edge and server authentication.
 */
export async function signAuthToken(payload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

/**
 * Verifies a JWT token and returns the decoded payload, or null if invalid.
 */
export async function verifyAuthToken(token) {
  if (!token || typeof token !== "string") {
    return null;
  }
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (!payload?.userId || !payload?.role) {
      return null;
    }
    return {
      userId: String(payload.userId),
      role: String(payload.role),
      profileId: payload.profileId ? String(payload.profileId) : null,
      email: String(payload.email || ""),
      name: String(payload.name || ""),
    };
  } catch {
    return null;
  }
}
