import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import {
  Complaint,
  Course,
  Faculty,
  PaperEvaluation,
  Student,
} from "@/lib/models";
import { handleApiError } from "@/lib/apiHelpers";
import { requireAuth } from "@/lib/auth";

export async function GET(request) {
  try {
    const { user, errorResponse } = await requireAuth(request, ["faculty"]);
    if (errorResponse) return errorResponse;

    await connectDB();

    const facultyProfile = user.profileId
      ? await Faculty.findById(user.profileId).lean()
      : null;

    const deptQuery = facultyProfile?.department
      ? { department: facultyProfile.department, status: "Active" }
      : { status: "Active" };

    const [
      departmentStudentsCount,
      departmentCoursesCount,
      papersCheckedCount,
      openComplaintsCount,
      recentEvaluations,
      recentComplaints,
    ] = await Promise.all([
      Student.countDocuments(deptQuery),
      facultyProfile?.department
        ? Course.countDocuments({ department: facultyProfile.department })
        : Course.countDocuments(),
      user.profileId
        ? PaperEvaluation.countDocuments({ facultyId: user.profileId })
        : 0,
      Complaint.countDocuments({
        raisedByUserId: user.userId,
        status: { $in: ["Pending", "On Hold"] },
      }),
      user.profileId
        ? PaperEvaluation.find({ facultyId: user.profileId })
            .populate("studentId", "studentId fullName")
            .sort({ createdAt: -1 })
            .limit(5)
            .lean()
        : [],
      Complaint.find({ raisedByUserId: user.userId })
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    return NextResponse.json({
      profile: facultyProfile,
      kpis: {
        departmentStudentsCount,
        departmentCoursesCount,
        papersCheckedCount,
        openComplaintsCount,
      },
      recentEvaluations,
      recentComplaints,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
