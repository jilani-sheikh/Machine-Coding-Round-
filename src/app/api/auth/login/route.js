import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { User } from "@/lib/models";
import {
  AUTH_COOKIE_NAME,
  ROLE_HOME_PATHS,
  signAuthToken,
} from "@/lib/jwt";
import { buildAuthCookieOptions } from "@/lib/auth";
import { handleApiError } from "@/lib/apiHelpers";

export async function POST(request) {
  try {
    await connectDB();

    const body = await request.json();
    const email = body.email?.trim().toLowerCase();
    const password = body.password;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const user = await User.findOne({ email });
    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const passwordValid = await bcrypt.compare(password, user.passwordHash);
    if (!passwordValid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const tokenPayload = {
      userId: String(user._id),
      role: user.role,
      profileId: user.profileId ? String(user.profileId) : null,
      email: user.email,
      name: user.name,
    };

    const token = await signAuthToken(tokenPayload);
    const redirectPath = ROLE_HOME_PATHS[user.role] || "/";

    const response = NextResponse.json({
      user: tokenPayload,
      role: user.role,
      redirectPath,
      message: "Signed in successfully.",
    });

    response.cookies.set(
      AUTH_COOKIE_NAME,
      token,
      buildAuthCookieOptions(request)
    );

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
