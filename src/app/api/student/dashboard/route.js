import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import {
  Attendance,
  Complaint,
  PaperEvaluation,
  Student,
} from "@/lib/models";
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

    const studentId = user.profileId;

    const [studentProfile, attendanceDocs, checkedPapers, complaints] =
      await Promise.all([
        Student.findById(studentId).lean(),
        Attendance.find({ "records.studentId": studentId })
          .select("date records")
          .lean(),
        PaperEvaluation.find({ studentId, status: "Checked" })
          .populate("facultyId", "fullName designation")
          .sort({ examDate: -1, createdAt: -1 })
          .lean(),
        Complaint.find({ raisedByUserId: user.userId })
          .sort({ createdAt: -1 })
          .lean(),
      ]);

    if (!studentProfile) {
      return NextResponse.json(
        { error: "Linked student record was not found." },
        { status: 404 }
      );
    }

    let presentCount = 0;
    let totalClasses = 0;
    for (const doc of attendanceDocs) {
      const rec = doc.records?.find(
        (r) => String(r.studentId) === String(studentId)
      );
      if (rec) {
        totalClasses += 1;
        if (rec.status === "Present") presentCount += 1;
      }
    }

    const attendancePercentage =
      totalClasses > 0 ? Math.round((presentCount / totalClasses) * 100) : 0;

    const openComplaintsCount = complaints.filter(
      (c) => c.status === "Pending" || c.status === "On Hold"
    ).length;

    return NextResponse.json({
      profile: studentProfile,
      kpis: {
        attendancePercentage,
        presentCount,
        totalClasses,
        checkedPapersCount: checkedPapers.length,
        totalComplaintsCount: complaints.length,
        openComplaintsCount,
      },
      recentEvaluations: checkedPapers.slice(0, 5),
      recentComplaints: complaints.slice(0, 5),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
