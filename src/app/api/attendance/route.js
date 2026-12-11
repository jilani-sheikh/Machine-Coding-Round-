import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { Attendance, Faculty, Student } from "@/lib/models";
import { handleApiError, isValidObjectId } from "@/lib/apiHelpers";
import { requireAuth } from "@/lib/auth";

export async function GET(request) {
  try {
    const { user, errorResponse } = await requireAuth(request, [
      "admin",
      "faculty",
    ]);
    if (errorResponse) return errorResponse;

    await connectDB();

    const { searchParams } = new URL(request.url);
    const department = searchParams.get("department")?.trim() || "";
    const course = searchParams.get("course")?.trim() || "";
    const date = searchParams.get("date")?.trim() || "";

    if (!department || !course || !date) {
      return NextResponse.json(
        { error: "Department, course, and date query parameters are required." },
        { status: 400 }
      );
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json(
        { error: "Date must be in YYYY-MM-DD format." },
        { status: 400 }
      );
    }

    if (user.role === "faculty" && user.profileId) {
      const facultyDoc = await Faculty.findById(user.profileId)
        .select("department")
        .lean();
      if (facultyDoc && facultyDoc.department !== department) {
        return NextResponse.json(
          { error: "Forbidden. You can only manage attendance for your department." },
          { status: 403 }
        );
      }
    }

    const [activeStudents, existingAttendance] = await Promise.all([
      Student.find({
        department,
        course,
        status: "Active",
      })
        .sort({ studentId: 1 })
        .select("_id studentId fullName email")
        .lean(),
      Attendance.findOne({ department, course, date }).lean(),
    ]);

    const statusMap = new Map();
    if (existingAttendance?.records) {
      for (const rec of existingAttendance.records) {
        statusMap.set(String(rec.studentId), rec.status);
      }
    }

    const students = activeStudents.map((student) => ({
      _id: String(student._id),
      studentId: student.studentId,
      fullName: student.fullName,
      email: student.email,
      status: statusMap.get(String(student._id)) || "Present",
    }));

    return NextResponse.json({
      department,
      course,
      date,
      alreadyRecorded: Boolean(existingAttendance),
      attendanceId: existingAttendance ? String(existingAttendance._id) : null,
      students,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request) {
  try {
    const { user, errorResponse } = await requireAuth(request, [
      "admin",
      "faculty",
    ]);
    if (errorResponse) return errorResponse;

    await connectDB();

    const body = await request.json();
    const department = body.department?.trim();
    const course = body.course?.trim();
    const date = body.date?.trim();
    const records = body.records;

    if (!department || !course || !date) {
      return NextResponse.json(
        { error: "Department, course, and date are required." },
        { status: 400 }
      );
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json(
        { error: "Date must be in YYYY-MM-DD format." },
        { status: 400 }
      );
    }

    if (user.role === "faculty" && user.profileId) {
      const facultyDoc = await Faculty.findById(user.profileId)
        .select("department")
        .lean();
      if (facultyDoc && facultyDoc.department !== department) {
        return NextResponse.json(
          { error: "Forbidden. You can only mark attendance for your department." },
          { status: 403 }
        );
      }
    }

    if (!Array.isArray(records) || records.length === 0) {
      return NextResponse.json(
        { error: "At least one student attendance record is required." },
        { status: 400 }
      );
    }

    const sanitizedRecords = [];
    for (const item of records) {
      if (!item?.studentId || !isValidObjectId(item.studentId)) {
        return NextResponse.json(
          { error: "Invalid student reference in attendance records." },
          { status: 400 }
        );
      }
      if (item.status !== "Present" && item.status !== "Absent") {
        return NextResponse.json(
          { error: "Attendance status must be Present or Absent." },
          { status: 400 }
        );
      }
      sanitizedRecords.push({
        studentId: item.studentId,
        status: item.status,
      });
    }

    const attendance = await Attendance.findOneAndUpdate(
      { department, course, date },
      {
        $set: {
          department,
          course,
          date,
          records: sanitizedRecords,
        },
      },
      {
        upsert: true,
        returnDocument: "after",
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    ).lean();

    return NextResponse.json({
      attendance,
      message: "Attendance saved successfully.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
