import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { Student, Attendance } from "@/lib/models";
import { EMAIL_REGEX, TEN_DIGIT_REGEX } from "@/lib/constants";
import { handleApiError, isValidObjectId } from "@/lib/apiHelpers";

export async function GET(request, { params }) {
  try {
    await connectDB();
    const { id } = await params;

    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid student ID." }, { status: 400 });
    }

    const student = await Student.findById(id).lean();
    if (!student) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    return NextResponse.json({ student });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request, { params }) {
  try {
    await connectDB();
    const { id } = await params;

    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid student ID." }, { status: 400 });
    }

    const body = await request.json();
    const fullName = body.fullName?.trim();
    const email = body.email?.trim().toLowerCase();
    const mobile = body.mobile?.trim();
    const gender = body.gender?.trim();
    const department = body.department?.trim();
    const course = body.course?.trim();
    const admissionDate = body.admissionDate?.trim();
    const status = body.status?.trim() || "Active";

    if (
      !fullName ||
      !email ||
      !mobile ||
      !gender ||
      !department ||
      !course ||
      !admissionDate
    ) {
      return NextResponse.json(
        { error: "All required student fields must be provided." },
        { status: 400 }
      );
    }

    if (!EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (!TEN_DIGIT_REGEX.test(mobile)) {
      return NextResponse.json(
        { error: "Mobile number must be exactly 10 digits." },
        { status: 400 }
      );
    }

    const duplicateEmail = await Student.exists({
      email,
      _id: { $ne: id },
    });
    if (duplicateEmail) {
      return NextResponse.json(
        { error: "A student with this email address already exists." },
        { status: 400 }
      );
    }

    const updatedStudent = await Student.findByIdAndUpdate(
      id,
      {
        $set: {
          fullName,
          email,
          mobile,
          gender,
          department,
          course,
          admissionDate,
          status,
        },
      },
      { returnDocument: "after", runValidators: true }
    ).lean();

    if (!updatedStudent) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    return NextResponse.json({
      student: updatedStudent,
      message: "Student updated successfully.",
    });
  } catch (error) {
    return handleApiError(error, {
      email: "A student with this email address already exists.",
    });
  }
}

export async function DELETE(request, { params }) {
  try {
    await connectDB();
    const { id } = await params;

    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid student ID." }, { status: 400 });
    }

    const deletedStudent = await Student.findByIdAndDelete(id).lean();
    if (!deletedStudent) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    // Clean up attendance references to deleted student
    await Attendance.updateMany(
      {},
      { $pull: { records: { studentId: deletedStudent._id } } }
    );

    return NextResponse.json({
      message: "Student deleted successfully.",
      student: deletedStudent,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
