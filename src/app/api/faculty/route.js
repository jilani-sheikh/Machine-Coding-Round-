import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { Faculty, User } from "@/lib/models";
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
    const { errorResponse } = await requireAuth(request, ["admin"]);
    if (errorResponse) return errorResponse;

    await connectDB();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";
    const department = searchParams.get("department")?.trim() || "";

    const query = {};

    if (search) {
      query.fullName = new RegExp(escapeRegex(search), "i");
    }

    if (department && department !== "All") {
      query.department = department;
    }

    const faculty = await Faculty.find(query)
      .sort({ createdAt: -1, facultyId: -1 })
      .lean();

    return NextResponse.json({
      faculty,
      total: faculty.length,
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
    const phone = body.phone?.trim();
    const department = body.department?.trim();
    const designation = body.designation?.trim();
    const experience = Number(body.experience);

    if (
      !fullName ||
      !email ||
      !phone ||
      !department ||
      !designation ||
      body.experience === undefined ||
      body.experience === "" ||
      Number.isNaN(experience)
    ) {
      return NextResponse.json(
        { error: "All required faculty fields must be provided." },
        { status: 400 }
      );
    }

    if (!EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (!TEN_DIGIT_REGEX.test(phone)) {
      return NextResponse.json(
        { error: "Phone number must be exactly 10 digits." },
        { status: 400 }
      );
    }

    if (experience < 0) {
      return NextResponse.json(
        { error: "Experience cannot be negative." },
        { status: 400 }
      );
    }

    const [existingEmail, existingUserEmail] = await Promise.all([
      Faculty.exists({ email }),
      User.exists({ email }),
    ]);

    if (existingEmail || existingUserEmail) {
      return NextResponse.json(
        { error: "A faculty or user account with this email address already exists." },
        { status: 400 }
      );
    }

    const facultyId = await generateNextId(Faculty, "facultyId", "FAC");

    const member = await Faculty.create({
      facultyId,
      fullName,
      email,
      phone,
      department,
      designation,
      experience,
    });

    await provisionUserAccount({
      name: member.fullName,
      email: member.email,
      role: "faculty",
      profileId: member._id,
      defaultPassword: DEFAULT_PASSWORDS.faculty,
    });

    return NextResponse.json(
      {
        faculty: member,
        provisionedCredentials: {
          email: member.email,
          defaultPassword: DEFAULT_PASSWORDS.faculty,
        },
        message: `Faculty created. Login provisioned: ${member.email} / ${DEFAULT_PASSWORDS.faculty}`,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error, {
      email: "A faculty member with this email address already exists.",
      facultyId: "Faculty ID conflict occurred. Please try again.",
    });
  }
}
