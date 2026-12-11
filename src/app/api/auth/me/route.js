import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { Faculty, Student, User } from "@/lib/models";
import { requireAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/apiHelpers";

export async function GET(request) {
  try {
    const { user, errorResponse } = await requireAuth(request);
    if (errorResponse) return errorResponse;

    await connectDB();
    const dbUser = await User.findById(user.userId)
      .select("-passwordHash")
      .lean();

    if (!dbUser) {
      return NextResponse.json(
        { error: "Authenticated user account no longer exists." },
        { status: 401 }
      );
    }

    let profile = null;
    if (dbUser.role === "student" && dbUser.profileId) {
      profile = await Student.findById(dbUser.profileId).lean();
    } else if (dbUser.role === "faculty" && dbUser.profileId) {
      profile = await Faculty.findById(dbUser.profileId).lean();
    }

    return NextResponse.json({
      user: {
        userId: String(dbUser._id),
        name: dbUser.name,
        email: dbUser.email,
        role: dbUser.role,
        profileId: dbUser.profileId ? String(dbUser.profileId) : null,
      },
      profile,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
