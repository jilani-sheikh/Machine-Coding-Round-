import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { Student } from "@/lib/models";
import { EMAIL_REGEX, TEN_DIGIT_REGEX } from "@/lib/constants";
import {
  escapeRegex,
  generateNextId,
  handleApiError,
} from "@/lib/apiHelpers";

export async function GET(request) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";
    const department = searchParams.get("department")?.trim() || "";
    const status = searchParams.get("status")?.trim() || "";

    const query = {};

    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      query.$or = [{ fullName: regex }, { email: regex }];
    }

    if (department && department !== "All") {
      query.department = department;
    }

    if (status && status !== "All") {
      query.status = status;
    }

    const students = await Student.find(query)
      .sort({ createdAt: -1, studentId: -1 })
      .lean();

    return NextResponse.json({
      students,
      total: students.length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request) {
  try {
    await connectDB();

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

    const existingEmail = await Student.exists({ email });
    if (existingEmail) {
      return NextResponse.json(
        { error: "A student with this email address already exists." },
        { status: 400 }
      );
    }

    const studentId = await generateNextId(Student, "studentId", "STU");

    const student = await Student.create({
      studentId,
      fullName,
      email,
      mobile,
      gender,
      department,
      course,
      admissionDate,
      status,
    });

    return NextResponse.json(
      { student, message: "Student created successfully." },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error, {
      email: "A student with this email address already exists.",
      studentId: "Student ID conflict occurred. Please try again.",
    });
  }
}
