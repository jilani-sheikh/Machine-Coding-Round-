import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { Student, User } from "@/lib/models";
import {
  DEFAULT_PASSWORDS,
  EMAIL_REGEX,
  TEN_DIGIT_REGEX,
} from "@/lib/constants";
import {
  escapeRegex,
  generateNextId,
  handleApiError,
} from "@/lib/apiHelpers";
import { provisionUserAccount, requireAuth } from "@/lib/auth";

export async function GET(request) {
  try {
    const { errorResponse } = await requireAuth(request, ["admin", "faculty"]);
    if (errorResponse) return errorResponse;

    await connectDB();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";
    const department = searchParams.get("department")?.trim() || "";
    const course = searchParams.get("course")?.trim() || "";
    const status = searchParams.get("status")?.trim() || "";

    const query = {};

    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      query.$or = [{ fullName: regex }, { email: regex }];
    }

    if (department && department !== "All") {
      query.department = department;
    }

    if (course && course !== "All") {
      query.course = course;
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
    const { errorResponse } = await requireAuth(request, ["admin"]);
    if (errorResponse) return errorResponse;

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

    const [existingEmail, existingUserEmail] = await Promise.all([
      Student.exists({ email }),
      User.exists({ email }),
    ]);

    if (existingEmail || existingUserEmail) {
      return NextResponse.json(
        { error: "A student or user account with this email address already exists." },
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

    await provisionUserAccount({
      name: student.fullName,
      email: student.email,
      role: "student",
      profileId: student._id,
      defaultPassword: DEFAULT_PASSWORDS.student,
    });

    return NextResponse.json(
      {
        student,
        provisionedCredentials: {
          email: student.email,
          defaultPassword: DEFAULT_PASSWORDS.student,
        },
        message: `Student created. Login provisioned: ${student.email} / ${DEFAULT_PASSWORDS.student}`,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error, {
      email: "A student with this email address already exists.",
      studentId: "Student ID conflict occurred. Please try again.",
    });
  }
}
