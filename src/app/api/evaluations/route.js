import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { Faculty, PaperEvaluation, Student } from "@/lib/models";
import {
  escapeRegex,
  generateNextId,
  handleApiError,
  isValidObjectId,
} from "@/lib/apiHelpers";
import { requireAuth } from "@/lib/auth";

export function validateAndSanitizeQuestions(questions) {
  if (!Array.isArray(questions) || questions.length === 0) {
    return { error: "At least one question row is required." };
  }

  const sanitized = [];
  let totalMaxMarks = 0;
  let totalObtainedMarks = 0;

  for (let i = 0; i < questions.length; i += 1) {
    const q = questions[i];
    const questionNumber = Number(q?.questionNumber ?? i + 1);
    const questionText = q?.questionText?.trim();
    const studentAnswer = q?.studentAnswer?.trim();
    const maxMarks = Number(q?.maxMarks);
    const marksObtained = Number(q?.marksObtained);
    const remarks = typeof q?.remarks === "string" ? q.remarks.trim() : "";

    if (!Number.isFinite(questionNumber) || questionNumber < 1) {
      return { error: `Row ${i + 1}: Question number must be at least 1.` };
    }
    if (!questionText) {
      return { error: `Q${questionNumber}: Question text is required.` };
    }
    if (!studentAnswer) {
      return { error: `Q${questionNumber}: Student answer is required.` };
    }
    if (!Number.isFinite(maxMarks) || maxMarks < 1) {
      return { error: `Q${questionNumber}: Max marks must be at least 1.` };
    }
    if (
      !Number.isFinite(marksObtained) ||
      marksObtained < 0 ||
      marksObtained > maxMarks
    ) {
      return {
        error: `Q${questionNumber}: Marks obtained must be between 0 and ${maxMarks}.`,
      };
    }

    totalMaxMarks += maxMarks;
    totalObtainedMarks += marksObtained;

    sanitized.push({
      questionNumber,
      questionText,
      studentAnswer,
      maxMarks,
      marksObtained,
      remarks,
    });
  }

  return {
    questions: sanitized,
    totalMaxMarks,
    totalObtainedMarks,
  };
}

export async function GET(request) {
  try {
    const { user, errorResponse } = await requireAuth(request, [
      "faculty",
      "admin",
    ]);
    if (errorResponse) return errorResponse;

    await connectDB();

    const { searchParams } = new URL(request.url);
    const course = searchParams.get("course")?.trim() || "";
    const status = searchParams.get("status")?.trim() || "";
    const search = searchParams.get("search")?.trim() || "";

    const query = {};
    if (user.role === "faculty") {
      if (!user.profileId) {
        return NextResponse.json({ evaluations: [], total: 0 });
      }
      query.facultyId = user.profileId;
    }

    if (course && course !== "All") {
      query.course = course;
    }
    if (status && status !== "All") {
      query.status = status;
    }
    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      query.$or = [
        { evaluationId: regex },
        { examTitle: regex },
        { course: regex },
      ];
    }

    const evaluations = await PaperEvaluation.find(query)
      .populate("studentId", "studentId fullName email department course")
      .populate("facultyId", "facultyId fullName designation")
      .sort({ createdAt: -1, evaluationId: -1 })
      .lean();

    return NextResponse.json({
      evaluations,
      total: evaluations.length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request) {
  try {
    const { user, errorResponse } = await requireAuth(request, [
      "faculty",
      "admin",
    ]);
    if (errorResponse) return errorResponse;

    await connectDB();

    const body = await request.json();
    const studentId = body.studentId?.trim();
    const department = body.department?.trim();
    const course = body.course?.trim();
    const examTitle = body.examTitle?.trim();
    const examDate = body.examDate?.trim();
    const overallFeedback =
      typeof body.overallFeedback === "string"
        ? body.overallFeedback.trim()
        : "";
    const status = body.status === "Draft" ? "Draft" : "Checked";

    if (!studentId || !isValidObjectId(studentId)) {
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

    const facultyId =
      user.role === "faculty" ? user.profileId : body.facultyId?.trim();

    if (!facultyId || !isValidObjectId(facultyId)) {
      return NextResponse.json(
        { error: "Valid faculty profile is required to evaluate papers." },
        { status: 400 }
      );
    }

    const [studentExists, facultyExists] = await Promise.all([
      Student.findById(studentId).select("_id department").lean(),
      Faculty.findById(facultyId).select("_id department").lean(),
    ]);

    if (!studentExists) {
      return NextResponse.json(
        { error: "Selected student was not found." },
        { status: 404 }
      );
    }
    if (!facultyExists) {
      return NextResponse.json(
        { error: "Linked faculty profile was not found." },
        { status: 404 }
      );
    }

    const validation = validateAndSanitizeQuestions(body.questions);
    if (validation.error) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const evaluationId = await generateNextId(
      PaperEvaluation,
      "evaluationId",
      "EVL"
    );

    const created = await PaperEvaluation.create({
      evaluationId,
      studentId,
      facultyId,
      department,
      course,
      examTitle,
      examDate,
      questions: validation.questions,
      totalMaxMarks: validation.totalMaxMarks,
      totalObtainedMarks: validation.totalObtainedMarks,
      overallFeedback,
      status,
    });

    const populated = await PaperEvaluation.findById(created._id)
      .populate("studentId", "studentId fullName email department course")
      .populate("facultyId", "facultyId fullName designation")
      .lean();

    return NextResponse.json(
      {
        evaluation: populated,
        message: "Paper evaluation saved successfully.",
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
