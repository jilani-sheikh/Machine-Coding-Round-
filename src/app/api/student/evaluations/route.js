import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { PaperEvaluation } from "@/lib/models";
import { handleApiError } from "@/lib/apiHelpers";
import { requireAuth } from "@/lib/auth";

export async function GET(request) {
  try {
    const { user, errorResponse } = await requireAuth(request, ["student"]);
    if (errorResponse) return errorResponse;

    await connectDB();

    if (!user.profileId) {
      return NextResponse.json(
        { error: "Student profile is not linked to this account." },
        { status: 404 }
      );
    }

    const evaluations = await PaperEvaluation.find({
      studentId: user.profileId,
      status: "Checked",
    })
      .populate("facultyId", "facultyId fullName designation department")
      .sort({ examDate: -1, createdAt: -1 })
      .lean();

    return NextResponse.json({
      evaluations,
      total: evaluations.length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
