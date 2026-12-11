import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { Complaint, Faculty, Student } from "@/lib/models";
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
} from "@/lib/constants";
import {
  escapeRegex,
  generateNextId,
  handleApiError,
  isValidObjectId,
} from "@/lib/apiHelpers";
import { requireAuth } from "@/lib/auth";

export async function GET(request) {
  try {
    const { user, errorResponse } = await requireAuth(request, [
      "admin",
      "faculty",
      "student",
    ]);
    if (errorResponse) return errorResponse;

    await connectDB();

    const { searchParams } = new URL(request.url);
    const roleFilter = searchParams.get("role")?.trim().toLowerCase() || "";
    const statusFilter = searchParams.get("status")?.trim() || "";
    const departmentFilter = searchParams.get("department")?.trim() || "";
    const search = searchParams.get("search")?.trim() || "";

    const query = {};

    if (user.role === "admin") {
      if (roleFilter && roleFilter !== "all") {
        query.raisedByRole = roleFilter;
      }
      if (departmentFilter && departmentFilter !== "All") {
        query.department = departmentFilter;
      }
    } else {
      // Strictly scope student & faculty views to their own complaints
      query.raisedByUserId = user.userId;
    }

    if (statusFilter && statusFilter !== "All") {
      query.status = statusFilter;
    }

    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      query.$or = [
        { complaintId: regex },
        { subject: regex },
        { raisedByName: regex },
      ];
    }

    const complaints = await Complaint.find(query)
      .sort({ createdAt: -1, complaintId: -1 })
      .lean();

    return NextResponse.json({
      complaints,
      total: complaints.length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request) {
  try {
    const { user, errorResponse } = await requireAuth(request, [
      "faculty",
      "student",
    ]);
    if (errorResponse) return errorResponse;

    await connectDB();

    const body = await request.json();
    const category = body.category?.trim();
    const subject = body.subject?.trim();
    const description = body.description?.trim();

    if (!category || !subject || !description) {
      return NextResponse.json(
        { error: "Category, subject, and description are required." },
        { status: 400 }
      );
    }

    if (!COMPLAINT_CATEGORIES.includes(category)) {
      return NextResponse.json(
        { error: "Invalid complaint category." },
        { status: 400 }
      );
    }

    let department = "General";
    let raisedByName = user.name || "User";

    if (user.role === "student" && user.profileId) {
      const student = await Student.findById(user.profileId)
        .select("fullName department")
        .lean();
      if (student) {
        department = student.department;
        raisedByName = student.fullName;
      }
    } else if (user.role === "faculty" && user.profileId) {
      const faculty = await Faculty.findById(user.profileId)
        .select("fullName department")
        .lean();
      if (faculty) {
        department = faculty.department;
        raisedByName = faculty.fullName;
      }
    }

    const complaintId = await generateNextId(Complaint, "complaintId", "CMP");

    const complaint = await Complaint.create({
      complaintId,
      raisedByUserId: user.userId,
      raisedByRole: user.role,
      raisedByName,
      department,
      category,
      subject,
      description,
      status: "Pending",
      resolutionRemark: "",
    });

    return NextResponse.json(
      { complaint, message: "Complaint submitted successfully." },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request) {
  try {
    const { errorResponse } = await requireAuth(request, ["admin"]);
    if (errorResponse) return errorResponse;

    await connectDB();

    const body = await request.json();
    const id = body.id?.trim();
    const status = body.status?.trim();
    const resolutionRemark =
      typeof body.resolutionRemark === "string"
        ? body.resolutionRemark.trim()
        : "";

    if (!id || !isValidObjectId(id)) {
      return NextResponse.json(
        { error: "Valid complaint ID is required." },
        { status: 400 }
      );
    }

    if (!status || !COMPLAINT_STATUSES.includes(status)) {
      return NextResponse.json(
        { error: "Status must be Pending, On Hold, or Resolved." },
        { status: 400 }
      );
    }

    const updatedComplaint = await Complaint.findByIdAndUpdate(
      id,
      {
        $set: {
          status,
          resolutionRemark,
        },
      },
      { returnDocument: "after", runValidators: true }
    ).lean();

    if (!updatedComplaint) {
      return NextResponse.json(
        { error: "Complaint not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      complaint: updatedComplaint,
      message: "Complaint status updated successfully.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
