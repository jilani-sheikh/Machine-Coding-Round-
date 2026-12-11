import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { Attendance, Student } from "@/lib/models";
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
    const [studentProfile, attendanceDocs] = await Promise.all([
      Student.findById(studentId).select("studentId fullName department course").lean(),
      Attendance.find({ "records.studentId": studentId })
        .sort({ date: -1, createdAt: -1 })
        .lean(),
    ]);

    const logs = [];
    let presentCount = 0;
    let absentCount = 0;

    for (const doc of attendanceDocs) {
      const entry = doc.records?.find(
        (r) => String(r.studentId) === String(studentId)
      );
      if (entry) {
        if (entry.status === "Present") presentCount += 1;
        else absentCount += 1;

        logs.push({
          _id: String(doc._id),
          date: doc.date,
          department: doc.department,
          course: doc.course,
          status: entry.status,
        });
      }
    }

    const totalClasses = logs.length;
    const percentage =
      totalClasses > 0 ? Math.round((presentCount / totalClasses) * 100) : 0;

    return NextResponse.json({
      student: studentProfile,
      summary: {
        totalClasses,
        presentCount,
        absentCount,
        percentage,
      },
      logs,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
