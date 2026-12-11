"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  RotateCcw,
  Pencil,
  Trash2,
  FileCheck2,
  Loader2,
  AlertCircle,
} from "lucide-react";
import Modal from "@/components/Modal";
import ConfirmDialog from "@/components/ConfirmDialog";
import EmptyState from "@/components/EmptyState";
import { TableSkeleton } from "@/components/TableSkeleton";
import { DepartmentBadge, IdBadge, StatusBadge } from "@/components/Badge";
import { useAuth } from "@/components/AuthProvider";
import { useToast } from "@/components/ToastProvider";
import { STANDARD_DEPARTMENTS, getTodayLocalDate } from "@/lib/constants";

function createDefaultQuestion(number = 1) {
  return {
    questionNumber: number,
    questionText: "",
    studentAnswer: "",
    maxMarks: "10",
    marksObtained: "0",
    remarks: "",
  };
}

export default function PaperCheckingPage() {
  const { profile } = useAuth();
  const toast = useToast();

  const [evaluations, setEvaluations] = useState([]);
  const [courses, setCourses] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

  // Filters
  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  // Modal & Form State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEval, setEditingEval] = useState(null);
  const [department, setDepartment] = useState("CSE");
  const [course, setCourse] = useState("");
  const [studentId, setStudentId] = useState("");
  const [examTitle, setExamTitle] = useState("");
  const [examDate, setExamDate] = useState("");
  const [overallFeedback, setOverallFeedback] = useState("");
  const [status, setStatus] = useState("Checked");
  const [questions, setQuestions] = useState([createDefaultQuestion(1)]);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/api/courses", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/students?status=Active", { cache: "no-store" }).then((r) =>
        r.json()
      ),
    ])
      .then(([coursesRes, studentsRes]) => {
        if (cancelled) return;
        setCourses(coursesRes.courses || []);
        setStudents(studentsRes.students || []);
      })
      .catch(() => {
        // Handled cleanly in dropdowns
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const fetchEvaluations = useCallback(async () => {
    try {
      setLoading(true);
      setFetchError("");
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (courseFilter !== "All") params.set("course", courseFilter);
      if (statusFilter !== "All") params.set("status", statusFilter);

      const res = await fetch(`/api/evaluations?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to load paper evaluations.");
      }
      setEvaluations(json.evaluations || []);
    } catch (err) {
      setFetchError(err.message || "Unable to load evaluations.");
    } finally {
      setLoading(false);
    }
  }, [search, courseFilter, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEvaluations();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchEvaluations]);

  const departmentOptions = useMemo(() => {
    const set = new Set(STANDARD_DEPARTMENTS);
    if (profile?.department) set.add(profile.department);
    courses.forEach((c) => c.department && set.add(c.department));
    return Array.from(set);
  }, [courses, profile]);

  const modalCourses = useMemo(() => {
    const matched = courses.filter((c) => c.department === department);
    return matched.length > 0 ? matched : courses;
  }, [courses, department]);

  const modalStudents = useMemo(() => {
    const exact = students.filter(
      (s) => s.department === department && (!course || s.course === course)
    );
    if (exact.length > 0) return exact;
    const deptMatches = students.filter((s) => s.department === department);
    return deptMatches.length > 0 ? deptMatches : students;
  }, [students, department, course]);

  const liveTotals = useMemo(() => {
    let totalMax = 0;
    let totalObtained = 0;
    for (const q of questions) {
      const m = Number(q.maxMarks);
      const o = Number(q.marksObtained);
      if (!Number.isNaN(m) && m > 0) totalMax += m;
      if (!Number.isNaN(o) && o >= 0) totalObtained += o;
    }
    const percentage =
      totalMax > 0 ? Math.round((totalObtained / totalMax) * 100) : 0;
    return {
      totalMax: Number(totalMax.toFixed(2)),
      totalObtained: Number(totalObtained.toFixed(2)),
      percentage,
    };
  }, [questions]);

  const openNewModal = () => {
    const defaultDept =
      profile?.department || departmentOptions[0] || "CSE";
    const deptCourses = courses.filter((c) => c.department === defaultDept);
    const defaultCourse =
      deptCourses[0]?.courseName || courses[0]?.courseName || "";
    const matchingStudents = students.filter(
      (s) =>
        s.department === defaultDept &&
        (!defaultCourse || s.course === defaultCourse)
    );
    const fallbackStudents =
      matchingStudents.length > 0
        ? matchingStudents
        : students.filter((s) => s.department === defaultDept);

    setEditingEval(null);
    setDepartment(defaultDept);
    setCourse(defaultCourse);
    setStudentId(fallbackStudents[0]?._id || students[0]?._id || "");
    setExamTitle("");
    setExamDate(getTodayLocalDate());
    setOverallFeedback("");
    setStatus("Checked");
    setQuestions([createDefaultQuestion(1)]);
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (ev) => {
    setEditingEval(ev);
    setDepartment(ev.department);
    setCourse(ev.course);
    setStudentId(ev.studentId?._id || ev.studentId || "");
    setExamTitle(ev.examTitle || "");
    setExamDate(ev.examDate || getTodayLocalDate());
    setOverallFeedback(ev.overallFeedback || "");
    setStatus(ev.status || "Checked");
    setQuestions(
      (ev.questions || []).map((q, idx) => ({
        questionNumber: q.questionNumber ?? idx + 1,
        questionText: q.questionText || "",
        studentAnswer: q.studentAnswer || "",
        maxMarks: String(q.maxMarks ?? 10),
        marksObtained: String(q.marksObtained ?? 0),
        remarks: q.remarks || "",
      }))
    );
    setFormError("");
    setModalOpen(true);
  };

  const handleDepartmentChange = (nextDept) => {
    setDepartment(nextDept);
    const matchedCourses = courses.filter((c) => c.department === nextDept);
    const nextCourse = matchedCourses[0]?.courseName || "";
    setCourse(nextCourse);
    const matchedStudents = students.filter(
      (s) =>
        s.department === nextDept && (!nextCourse || s.course === nextCourse)
    );
    const pool =
      matchedStudents.length > 0
        ? matchedStudents
        : students.filter((s) => s.department === nextDept);
    setStudentId(pool[0]?._id || "");
  };

  const handleCourseChange = (nextCourse) => {
    setCourse(nextCourse);
    const matchedStudents = students.filter(
      (s) => s.department === department && s.course === nextCourse
    );
    if (matchedStudents.length > 0) {
      setStudentId(matchedStudents[0]._id);
    }
  };

  const updateQuestion = (index, field, value) => {
    setQuestions((prev) =>
      prev.map((row, idx) =>
        idx === index ? { ...row, [field]: value } : row
      )
    );
  };

  const addQuestionRow = () => {
    setQuestions((prev) => {
      const nextNum =
        prev.reduce(
          (max, q) => Math.max(max, Number(q.questionNumber) || 0),
          0
        ) + 1;
      return [...prev, createDefaultQuestion(nextNum)];
    });
  };

  const removeQuestionRow = (index) => {
    if (questions.length <= 1) return;
    setQuestions((prev) => prev.filter((_, idx) => idx !== index));
  };

  const validateEvaluation = () => {
    if (!department.trim()) return "Please select a department.";
    if (!course.trim()) return "Please select a course.";
    if (!studentId) return "Please select an active student.";
    if (!examTitle.trim()) return "Exam title is required.";
    if (!examDate) return "Exam date is required.";
    if (questions.length === 0) return "Add at least one question to grade.";

    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      const qNum = Number(q.questionNumber);
      const maxM = Number(q.maxMarks);
      const obtM = Number(q.marksObtained);
      if (!Number.isFinite(qNum) || qNum < 1) {
        return `Row ${i + 1}: Question number must be at least 1.`;
      }
      if (!q.questionText.trim()) {
        return `Q${qNum}: Question text is required.`;
      }
      if (!q.studentAnswer.trim()) {
        return `Q${qNum}: Student answer is required.`;
      }
      if (!Number.isFinite(maxM) || maxM < 1) {
        return `Q${qNum}: Max marks must be at least 1.`;
      }
      if (!Number.isFinite(obtM) || obtM < 0 || obtM > maxM) {
        return `Q${qNum}: Marks obtained must be between 0 and ${maxM}.`;
      }
    }
    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErr = validateEvaluation();
    if (validationErr) {
      setFormError(validationErr);
      return;
    }

    try {
      setSubmitting(true);
      setFormError("");
      const isEdit = Boolean(editingEval);
      const url = isEdit
        ? `/api/evaluations/${editingEval._id}`
        : "/api/evaluations";
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId,
          department,
          course,
          examTitle: examTitle.trim(),
          examDate,
          overallFeedback: overallFeedback.trim(),
          status,
          questions: questions.map((q) => ({
            questionNumber: Number(q.questionNumber),
            questionText: q.questionText.trim(),
            studentAnswer: q.studentAnswer.trim(),
            maxMarks: Number(q.maxMarks),
            marksObtained: Number(q.marksObtained),
            remarks: q.remarks.trim(),
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error || "Failed to save paper evaluation.");
        return;
      }

      toast.success(
        isEdit
          ? "Checked paper updated successfully."
          : "Paper evaluated and saved successfully."
      );
      setModalOpen(false);
      await fetchEvaluations();
    } catch (err) {
      setFormError(err.message || "Network error saving evaluation.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      const res = await fetch(`/api/evaluations/${deleteTarget._id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to delete evaluation.");
      }
      toast.success(`${deleteTarget.evaluationId} deleted.`);
      setDeleteTarget(null);
      await fetchEvaluations();
    } catch (err) {
      toast.error(err.message || "Could not delete evaluation.");
    } finally {
      setDeleting(false);
    }
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    courseFilter !== "All" ||
    statusFilter !== "All";

  const uniqueCourseFilters = useMemo(() => {
    const set = new Set();
    courses.forEach((c) => c.courseName && set.add(c.courseName));
    evaluations.forEach((e) => e.course && set.add(e.course));
    return Array.from(set);
  }, [courses, evaluations]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Paper Checking &amp; Marking
            </h1>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-600/15">
              {evaluations.length}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Evaluate exam answers question-by-question with automatic totals and detailed remarks.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Check New Paper
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search evaluation ID or exam title..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              aria-label="Filter by Course"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="All">All Courses</option>
              {uniqueCourseFilters.map((cName) => (
                <option key={cName} value={cName}>
                  {cName}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by Status"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="All">All Statuses</option>
              <option value="Checked">Checked</option>
              <option value="Draft">Draft</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCourseFilter("All");
                setStatusFilter("All");
              }}
              disabled={!hasActiveFilters}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          </div>
        </div>
      </div>

      {fetchError ? (
        <div className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4">
          <div className="flex items-center gap-3 text-sm text-rose-800">
            <AlertCircle className="h-5 w-5 text-rose-600" />
            <span>{fetchError}</span>
          </div>
          <button
            type="button"
            onClick={fetchEvaluations}
            className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      ) : null}

      {/* Evaluations Table */}
      {loading ? (
        <TableSkeleton rows={5} columns={7} />
      ) : evaluations.length === 0 ? (
        <EmptyState
          icon={FileCheck2}
          title={
            hasActiveFilters
              ? "No matching evaluations found"
              : "No papers evaluated yet"
          }
          description={
            hasActiveFilters
              ? "Try clearing your search or filters."
              : "Click Check New Paper to grade a student's exam script question by question."
          }
          action={
            hasActiveFilters ? (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCourseFilter("All");
                  setStatusFilter("All");
                }}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Reset Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={openNewModal}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                Check New Paper
              </button>
            )
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3.5">Eval ID</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Student</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Department</th>
                  <th className="px-4 py-3.5">Course &amp; Exam</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Exam Date</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Score</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Status</th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {evaluations.map((ev) => {
                  const pct =
                    ev.totalMaxMarks > 0
                      ? Math.round(
                          (ev.totalObtainedMarks / ev.totalMaxMarks) * 100
                        )
                      : 0;
                  return (
                    <tr
                      key={ev._id}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <IdBadge value={ev.evaluationId} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <p className="font-medium text-slate-900">
                          {ev.studentId?.fullName || "Unknown Student"}
                        </p>
                        {ev.studentId?.studentId ? (
                          <p className="text-xs text-slate-500">
                            {ev.studentId.studentId}
                          </p>
                        ) : null}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <DepartmentBadge department={ev.department} />
                      </td>
                      <td className="max-w-xs px-4 py-3.5">
                        <p className="truncate font-semibold text-slate-900">
                          {ev.examTitle}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {ev.course} • {ev.questions?.length || 0} Questions
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                        {ev.examDate}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span className="font-bold text-slate-900">
                          {ev.totalObtainedMarks} / {ev.totalMaxMarks}
                        </span>
                        <span className="ml-1.5 text-xs font-semibold text-indigo-600">
                          ({pct}%)
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <StatusBadge status={ev.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(ev)}
                            title="View / Edit Paper"
                            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-indigo-50 hover:text-indigo-600"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(ev)}
                            title="Delete Evaluation"
                            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Question-by-Question Grading Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => !submitting && setModalOpen(false)}
        title={
          editingEval
            ? `Edit Paper Evaluation (${editingEval.evaluationId})`
            : "Check New Paper — Question-Wise Grading"
        }
        subtitle="Grade each question individually; total marks and percentage update automatically."
        maxWidth="max-w-4xl"
      >
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {formError ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{formError}</span>
            </div>
          ) : null}

          {/* Paper Metadata */}
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Department
              </label>
              <select
                value={department}
                onChange={(e) => handleDepartmentChange(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {departmentOptions.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Course
              </label>
              <select
                value={course}
                onChange={(e) => handleCourseChange(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">Select course</option>
                {modalCourses.map((c) => (
                  <option key={c._id} value={c.courseName}>
                    {c.courseName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Student
              </label>
              <select
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">Select active student</option>
                {modalStudents.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.fullName} ({s.studentId})
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Exam Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                placeholder="e.g., Mid-Semester Exam — Data Structures"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Exam Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {/* Dynamic Question-by-Question Builder */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                Question-Wise Evaluation ({questions.length}{" "}
                {questions.length === 1 ? "Question" : "Questions"})
              </h3>
              <button
                type="button"
                onClick={addQuestionRow}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Question
              </button>
            </div>

            <div className="space-y-3">
              {questions.map((q, idx) => {
                const maxM = Number(q.maxMarks);
                const obtM = Number(q.marksObtained);
                const marksInvalid =
                  Number.isNaN(obtM) ||
                  obtM < 0 ||
                  (!Number.isNaN(maxM) && obtM > maxM);

                return (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
                  >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-bold text-white">
                          Q{q.questionNumber || idx + 1}
                        </span>
                        <label className="text-xs text-slate-500">
                          Question #
                          <input
                            type="number"
                            min="1"
                            value={q.questionNumber}
                            onChange={(e) =>
                              updateQuestion(
                                idx,
                                "questionNumber",
                                e.target.value
                              )
                            }
                            className="ml-1.5 w-16 rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-800"
                          />
                        </label>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeQuestionRow(idx)}
                        disabled={questions.length <= 1}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                          Question <span className="text-rose-500">*</span>
                        </label>
                        <textarea
                          rows={2}
                          value={q.questionText}
                          onChange={(e) =>
                            updateQuestion(idx, "questionText", e.target.value)
                          }
                          placeholder="Enter the exam question..."
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                          Student&apos;s Answer{" "}
                          <span className="text-rose-500">*</span>
                        </label>
                        <textarea
                          rows={2}
                          value={q.studentAnswer}
                          onChange={(e) =>
                            updateQuestion(idx, "studentAnswer", e.target.value)
                          }
                          placeholder="Summarize or transcribe student's answer..."
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-600">
                            Max Marks <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="number"
                            min="1"
                            step="0.5"
                            value={q.maxMarks}
                            onChange={(e) =>
                              updateQuestion(idx, "maxMarks", e.target.value)
                            }
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-600">
                            Marks Obtained{" "}
                            <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="number"
                            min="0"
                            max={q.maxMarks || undefined}
                            step="0.5"
                            value={q.marksObtained}
                            onChange={(e) =>
                              updateQuestion(
                                idx,
                                "marksObtained",
                                e.target.value
                              )
                            }
                            className={`w-full rounded-xl border px-3 py-2 text-sm font-semibold focus:outline-none focus:ring-2 ${
                              marksInvalid
                                ? "border-rose-300 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/20"
                                : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                            }`}
                          />
                          {marksInvalid ? (
                            <p className="mt-0.5 text-[11px] text-rose-600">
                              Must be 0 to {q.maxMarks}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                          Question Remark
                        </label>
                        <input
                          type="text"
                          value={q.remarks}
                          onChange={(e) =>
                            updateQuestion(idx, "remarks", e.target.value)
                          }
                          placeholder="Specific feedback for this answer..."
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Totals Summary Bar */}
          <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
                  Live Computed Score
                </p>
                <p className="mt-0.5 text-lg font-bold text-slate-900">
                  {liveTotals.totalObtained} / {liveTotals.totalMax} Marks
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-sm font-bold ${
                  liveTotals.percentage >= 75
                    ? "bg-emerald-100 text-emerald-800"
                    : liveTotals.percentage >= 40
                    ? "bg-indigo-100 text-indigo-800"
                    : "bg-rose-100 text-rose-800"
                }`}
              >
                {liveTotals.percentage}%
              </span>
            </div>
            <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-white">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  liveTotals.percentage >= 75
                    ? "bg-emerald-500"
                    : liveTotals.percentage >= 40
                    ? "bg-indigo-600"
                    : "bg-rose-500"
                }`}
                style={{ width: `${Math.min(liveTotals.percentage, 100)}%` }}
              />
            </div>
          </div>

          {/* Overall Feedback & Status */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Overall Faculty Feedback
              </label>
              <textarea
                rows={2}
                value={overallFeedback}
                onChange={(e) => setOverallFeedback(e.target.value)}
                placeholder="Overall summary of student performance..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Publish Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="Checked">Checked (Publish to Student)</option>
                <option value="Draft">Draft (Save Internally)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              disabled={submitting}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : editingEval ? (
                "Update Evaluation"
              ) : (
                "Save & Publish Paper"
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        isLoading={deleting}
        title="Delete Evaluation"
        message={
          deleteTarget
            ? `Are you sure you want to delete evaluation ${deleteTarget.evaluationId} (${deleteTarget.examTitle})?`
            : ""
        }
      />
    </div>
  );
}
