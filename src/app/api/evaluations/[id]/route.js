import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { PaperEvaluation, Student } from "@/lib/models";
import { handleApiError, isValidObjectId } from "@/lib/apiHelpers";
import { requireAuth } from "@/lib/auth";
import { validateAndSanitizeQuestions } from "@/app/api/evaluations/route";

export async function GET(request, { params }) {
  try {
    const { user, errorResponse } = await requireAuth(request, [
      "faculty",
      "admin",
    ]);
    if (errorResponse) return errorResponse;

    await connectDB();
    const { id } = await params;

    if (!isValidObjectId(id)) {
      return NextResponse.json(
        { error: "Invalid evaluation ID." },
        { status: 400 }
      );
    }

    const evaluation = await PaperEvaluation.findById(id)
      .populate("studentId", "studentId fullName email department course")
      .populate("facultyId", "facultyId fullName designation")
      .lean();

    if (!evaluation) {
      return NextResponse.json(
        { error: "Evaluation not found." },
        { status: 404 }
      );
    }

    if (
      user.role === "faculty" &&
      String(evaluation.facultyId?._id || evaluation.facultyId) !==
        String(user.profileId)
    ) {
      return NextResponse.json(
        { error: "Forbidden. You can only access your own evaluations." },
        { status: 403 }
      );
    }

    return NextResponse.json({ evaluation });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request, { params }) {
  try {
    const { user, errorResponse } = await requireAuth(request, [
      "faculty",
      "admin",
    ]);
    if (errorResponse) return errorResponse;

    await connectDB();
    const { id } = await params;

    if (!isValidObjectId(id)) {
      return NextResponse.json(
        { error: "Invalid evaluation ID." },
        { status: 400 }
      );
    }

    const existing = await PaperEvaluation.findById(id).lean();
    if (!existing) {
      return NextResponse.json(
        { error: "Evaluation not found." },
        { status: 404 }
      );
    }

    if (
      user.role === "faculty" &&
      String(existing.facultyId) !== String(user.profileId)
    ) {
      return NextResponse.json(
        { error: "Forbidden. You can only edit your own evaluations." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const studentId = body.studentId?.trim() || String(existing.studentId);
    const department = body.department?.trim();
    const course = body.course?.trim();
    const examTitle = body.examTitle?.trim();
    const examDate = body.examDate?.trim();
    const overallFeedback =
      typeof body.overallFeedback === "string"
        ? body.overallFeedback.trim()
        : "";
    const status = body.status === "Draft" ? "Draft" : "Checked";

    if (!isValidObjectId(studentId)) {
      return NextResponse.json(
        { error: "Please select a valid student." },
        { status: 400 }
      );
    }

    if (!department || !course || !examTitle || !examDate) {
      return NextResponse.json(
        { error: "Department, course, exam title, and exam date are required." },
        { status: 400 }
      );
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(examDate)) {
      return NextResponse.json(
        { error: "Exam date must be in YYYY-MM-DD format." },
        { status: 400 }
      );
    }

    const studentExists = await Student.exists({ _id: studentId });
    if (!studentExists) {
      return NextResponse.json(
        { error: "Selected student was not found." },
        { status: 404 }
      );
    }

    const validation = validateAndSanitizeQuestions(body.questions);
    if (validation.error) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const updated = await PaperEvaluation.findByIdAndUpdate(
      id,
      {
        $set: {
          studentId,
          department,
          course,
          examTitle,
          examDate,
          questions: validation.questions,
          totalMaxMarks: validation.totalMaxMarks,
          totalObtainedMarks: validation.totalObtainedMarks,
          overallFeedback,
          status,
        },
      },
      { returnDocument: "after", runValidators: true }
    )
      .populate("studentId", "studentId fullName email department course")
      .populate("facultyId", "facultyId fullName designation")
      .lean();

    return NextResponse.json({
      evaluation: updated,
      message: "Paper evaluation updated successfully.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request, { params }) {
  try {
    const { user, errorResponse } = await requireAuth(request, [
      "faculty",
      "admin",
    ]);
    if (errorResponse) return errorResponse;

    await connectDB();
    const { id } = await params;

    if (!isValidObjectId(id)) {
      return NextResponse.json(
        { error: "Invalid evaluation ID." },
        { status: 400 }
      );
    }

    const existing = await PaperEvaluation.findById(id).lean();
    if (!existing) {
      return NextResponse.json(
        { error: "Evaluation not found." },
        { status: 404 }
      );
    }

    if (
      user.role === "faculty" &&
      String(existing.facultyId) !== String(user.profileId)
    ) {
      return NextResponse.json(
        { error: "Forbidden. You can only delete your own evaluations." },
        { status: 403 }
      );
    }

    await PaperEvaluation.findByIdAndDelete(id);

    return NextResponse.json({
      message: "Evaluation deleted successfully.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
