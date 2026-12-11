import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { Course } from "@/lib/models";
import { handleApiError, isValidObjectId } from "@/lib/apiHelpers";
import { requireAuth } from "@/lib/auth";

export async function GET(request, { params }) {
  try {
    const { errorResponse } = await requireAuth(request, ["admin"]);
    if (errorResponse) return errorResponse;

    await connectDB();
    const { id } = await params;

    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid course ID." }, { status: 400 });
    }

    const course = await Course.findById(id).lean();
    if (!course) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    return NextResponse.json({ course });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request, { params }) {
  try {
    const { errorResponse } = await requireAuth(request, ["admin"]);
    if (errorResponse) return errorResponse;

    await connectDB();
    const { id } = await params;

    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid course ID." }, { status: 400 });
    }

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

    const duplicateCode = await Course.exists({
      courseCode,
      _id: { $ne: id },
    });
    if (duplicateCode) {
      return NextResponse.json(
        { error: `Course code "${courseCode}" already exists.` },
        { status: 400 }
      );
    }

    const updatedCourse = await Course.findByIdAndUpdate(
      id,
      {
        $set: {
          courseName,
          courseCode,
          department,
          duration,
          courseFees,
        },
      },
      { returnDocument: "after", runValidators: true }
    ).lean();

    if (!updatedCourse) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    return NextResponse.json({
      course: updatedCourse,
      message: "Course updated successfully.",
    });
  } catch (error) {
    return handleApiError(error, {
      courseCode: "Course code already exists.",
    });
  }
}

export async function DELETE(request, { params }) {
  try {
    const { errorResponse } = await requireAuth(request, ["admin"]);
    if (errorResponse) return errorResponse;

    await connectDB();
    const { id } = await params;

    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid course ID." }, { status: 400 });
    }

    const deletedCourse = await Course.findByIdAndDelete(id).lean();
    if (!deletedCourse) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    return NextResponse.json({
      message: "Course deleted successfully.",
      course: deletedCourse,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
