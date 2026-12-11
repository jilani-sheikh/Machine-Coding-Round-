import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { Complaint } from "@/lib/models";
import { COMPLAINT_STATUSES } from "@/lib/constants";
import { handleApiError, isValidObjectId } from "@/lib/apiHelpers";
import { requireAuth } from "@/lib/auth";

export async function PATCH(request, { params }) {
  try {
    const { errorResponse } = await requireAuth(request, ["admin"]);
    if (errorResponse) return errorResponse;

    await connectDB();
    const { id } = await params;

    if (!isValidObjectId(id)) {
      return NextResponse.json(
        { error: "Invalid complaint ID." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const status = body.status?.trim();
    const resolutionRemark =
      typeof body.resolutionRemark === "string"
        ? body.resolutionRemark.trim()
        : "";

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
      message: "Complaint updated successfully.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
