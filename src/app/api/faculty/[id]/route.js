import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { Faculty, User } from "@/lib/models";
import { EMAIL_REGEX, TEN_DIGIT_REGEX } from "@/lib/constants";
import { handleApiError, isValidObjectId } from "@/lib/apiHelpers";
import { requireAuth } from "@/lib/auth";

export async function GET(request, { params }) {
  try {
    const { errorResponse } = await requireAuth(request, ["admin"]);
    if (errorResponse) return errorResponse;

    await connectDB();
    const { id } = await params;

    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid faculty ID." }, { status: 400 });
    }

    const member = await Faculty.findById(id).lean();
    if (!member) {
      return NextResponse.json(
        { error: "Faculty member not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ faculty: member });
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
      return NextResponse.json({ error: "Invalid faculty ID." }, { status: 400 });
    }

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

    const [duplicateEmail, duplicateUserEmail] = await Promise.all([
      Faculty.exists({ email, _id: { $ne: id } }),
      User.exists({ email, profileId: { $ne: id } }),
    ]);

    if (duplicateEmail || duplicateUserEmail) {
      return NextResponse.json(
        { error: "A faculty or user account with this email address already exists." },
        { status: 400 }
      );
    }

    const updatedFaculty = await Faculty.findByIdAndUpdate(
      id,
      {
        $set: {
          fullName,
          email,
          phone,
          department,
          designation,
          experience,
        },
      },
      { returnDocument: "after", runValidators: true }
    ).lean();

    if (!updatedFaculty) {
      return NextResponse.json(
        { error: "Faculty member not found." },
        { status: 404 }
      );
    }

    await User.findOneAndUpdate(
      { profileId: updatedFaculty._id, role: "faculty" },
      { $set: { name: updatedFaculty.fullName, email: updatedFaculty.email } }
    );

    return NextResponse.json({
      faculty: updatedFaculty,
      message: "Faculty member updated successfully.",
    });
  } catch (error) {
    return handleApiError(error, {
      email: "A faculty member with this email address already exists.",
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
      return NextResponse.json({ error: "Invalid faculty ID." }, { status: 400 });
    }

    const deletedFaculty = await Faculty.findByIdAndDelete(id).lean();
    if (!deletedFaculty) {
      return NextResponse.json(
        { error: "Faculty member not found." },
        { status: 404 }
      );
    }

    await User.deleteMany({ profileId: deletedFaculty._id, role: "faculty" });

    return NextResponse.json({
      message: "Faculty member deleted successfully.",
      faculty: deletedFaculty,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
