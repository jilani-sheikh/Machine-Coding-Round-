import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { Course } from "@/lib/models";
import {
  escapeRegex,
  generateNextId,
  handleApiError,
} from "@/lib/apiHelpers";
import { requireAuth } from "@/lib/auth";

export async function GET(request) {
  try {
    const { errorResponse } = await requireAuth(request, [
      "admin",
      "faculty",
      "student",
    ]);
    if (errorResponse) return errorResponse;

    await connectDB();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";
    const department = searchParams.get("department")?.trim() || "";

    const query = {};

    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      query.$or = [{ courseName: regex }, { courseCode: regex }];
    }

    if (department && department !== "All") {
      query.department = department;
    }

    const courses = await Course.find(query)
      .sort({ createdAt: -1, courseId: -1 })
      .lean();

    return NextResponse.json({
      courses,
      total: courses.length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request) {
  try {
    const { errorResponse } = await requireAuth(request, ["admin"]);
    if (errorResponse) return errorResponse;

    await connectDB();

    const body = await request.json();
    const courseName = body.courseName?.trim();
    const courseCode = body.courseCode?.trim().toUpperCase();
    const department = body.department?.trim();
    const duration = body.duration?.trim();
    const courseFees = Number(body.courseFees);

    if (
      !courseName ||
      !courseCode ||
      !department ||
      !duration ||
      body.courseFees === undefined ||
      body.courseFees === "" ||
      Number.isNaN(courseFees)
    ) {
      return NextResponse.json(
        { error: "All required course fields must be provided." },
        { status: 400 }
      );
    }

    if (courseFees < 0) {
      return NextResponse.json(
        { error: "Course fees cannot be negative." },
        { status: 400 }
      );
    }

    const existingCode = await Course.exists({ courseCode });
    if (existingCode) {
      return NextResponse.json(
        { error: `Course code "${courseCode}" already exists.` },
        { status: 400 }
      );
    }

    const courseId = await generateNextId(Course, "courseId", "CRS");

    const course = await Course.create({
      courseId,
      courseName,
      courseCode,
      department,
      duration,
      courseFees,
    });

    return NextResponse.json(
      { course, message: "Course created successfully." },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error, {
      courseCode: "Course code already exists.",
      courseId: "Course ID conflict occurred. Please try again.",
    });
  }
}
