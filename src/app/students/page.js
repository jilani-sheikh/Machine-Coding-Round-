"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  RotateCcw,
  Pencil,
  Trash2,
  GraduationCap,
  Loader2,
  AlertCircle,
} from "lucide-react";
import Modal from "@/components/Modal";
import ConfirmDialog from "@/components/ConfirmDialog";
import EmptyState from "@/components/EmptyState";
import { TableSkeleton } from "@/components/TableSkeleton";
import { IdBadge, DepartmentBadge, StatusBadge } from "@/components/Badge";
import { useToast } from "@/components/ToastProvider";
import {
  EMAIL_REGEX,
  GENDER_OPTIONS,
  STANDARD_DEPARTMENTS,
  STUDENT_STATUS_OPTIONS,
  TEN_DIGIT_REGEX,
  getTodayLocalDate,
} from "@/lib/constants";

const EMPTY_FORM = {
  fullName: "",
  email: "",
  mobile: "",
  gender: "Male",
  department: "CSE",
  course: "",
  admissionDate: "",
  status: "Active",
};

export default function StudentsPage() {
  const toast = useToast();

  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

  // Filters
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  // Modal & Form State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formApiError, setFormApiError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Delete Confirmation State
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [provisionedCreds, setProvisionedCreds] = useState(null);

  const fetchStudents = useCallback(async () => {
    try {
      setLoading(true);
      setFetchError("");
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (departmentFilter !== "All") params.set("department", departmentFilter);
      if (statusFilter !== "All") params.set("status", statusFilter);

      const res = await fetch(`/api/students?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to fetch students.");
      }
      setStudents(json.students || []);
    } catch (err) {
      setFetchError(err.message || "Unable to fetch students.");
    } finally {
      setLoading(false);
    }
  }, [search, departmentFilter, statusFilter]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/courses", { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json();
        if (!cancelled && res.ok && Array.isArray(json.courses)) {
          setCourses(json.courses);
        }
      })
      .catch(() => {
        // Non-blocking: course dropdown falls back gracefully
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchStudents();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchStudents]);

  const departmentOptions = useMemo(() => {
    const set = new Set(STANDARD_DEPARTMENTS);
    courses.forEach((c) => c.department && set.add(c.department));
    students.forEach((s) => s.department && set.add(s.department));
    return Array.from(set);
  }, [courses, students]);

  // Filter courses dynamically by selected department in modal, with fallback to all courses
  const { modalCourseOptions, usingCourseFallback } = useMemo(() => {
    const deptMatches = courses.filter(
      (c) => c.department === formData.department
    );
    const baseList = deptMatches.length > 0 ? deptMatches : courses;
    const isFallback = deptMatches.length === 0 && courses.length > 0;

    const names = baseList.map((c) => c.courseName);
    if (formData.course && !names.includes(formData.course)) {
      names.unshift(formData.course);
    }
    return {
      modalCourseOptions: names,
      usingCourseFallback: isFallback,
    };
  }, [courses, formData.department, formData.course]);

  const handleResetFilters = () => {
    setSearch("");
    setDepartmentFilter("All");
    setStatusFilter("All");
  };

  const openAddModal = () => {
    const defaultDept = departmentOptions[0] || "CSE";
    const matchingCourses = courses.filter((c) => c.department === defaultDept);
    const defaultCourse =
      matchingCourses[0]?.courseName || courses[0]?.courseName || "";

    setEditingStudent(null);
    setFormData({
      fullName: "",
      email: "",
      mobile: "",
      gender: "Male",
      department: defaultDept,
      course: defaultCourse,
      admissionDate: getTodayLocalDate(),
      status: "Active",
    });
    setFieldErrors({});
    setFormApiError("");
    setModalOpen(true);
  };

  const openEditModal = (student) => {
    setEditingStudent(student);
    setFormData({
      fullName: student.fullName || "",
      email: student.email || "",
      mobile: student.mobile || "",
      gender: student.gender || "Male",
      department: student.department || "CSE",
      course: student.course || "",
      admissionDate: student.admissionDate || getTodayLocalDate(),
      status: student.status || "Active",
    });
    setFieldErrors({});
    setFormApiError("");
    setModalOpen(true);
  };

  const handleDepartmentChange = (newDepartment) => {
    const matching = courses.filter((c) => c.department === newDepartment);
    const pool = matching.length > 0 ? matching : courses;
    const keepCurrent = pool.some((c) => c.courseName === formData.course);

    setFormData((prev) => ({
      ...prev,
      department: newDepartment,
      course: keepCurrent ? prev.course : pool[0]?.courseName || "",
    }));
    setFieldErrors((prev) => ({ ...prev, department: "", course: "" }));
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.fullName.trim()) errors.fullName = "Full name is required.";
    if (!formData.email.trim()) {
      errors.email = "Email address is required.";
    } else if (!EMAIL_REGEX.test(formData.email.trim())) {
      errors.email = "Please enter a valid email address.";
    }

    if (!formData.mobile.trim()) {
      errors.mobile = "Mobile number is required.";
    } else if (!TEN_DIGIT_REGEX.test(formData.mobile.trim())) {
      errors.mobile = "Mobile number must be exactly 10 digits.";
    }

    if (!formData.gender) errors.gender = "Gender is required.";
    if (!formData.department.trim()) errors.department = "Department is required.";
    if (!formData.course.trim()) errors.course = "Course is required.";
    if (!formData.admissionDate) {
      errors.admissionDate = "Admission date is required.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormApiError("");
    if (!validateForm()) return;

    try {
      setSubmitting(true);
      const isEdit = Boolean(editingStudent);
      const url = isEdit
        ? `/api/students/${editingStudent._id}`
        : "/api/students";
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const json = await res.json();

      if (!res.ok) {
        if (res.status === 400 && json.error?.toLowerCase().includes("email")) {
          setFieldErrors((prev) => ({ ...prev, email: json.error }));
        }
        setFormApiError(json.error || "Failed to save student record.");
        return;
      }

      if (!isEdit && json.provisionedCredentials) {
        setProvisionedCreds(json.provisionedCredentials);
        toast.success(
          `Student registered! Login: ${json.provisionedCredentials.email} / ${json.provisionedCredentials.defaultPassword}`,
          7000
        );
      } else {
        toast.success(
          isEdit
            ? "Student updated successfully."
            : "Student registered successfully."
        );
      }
      setModalOpen(false);
      await fetchStudents();
    } catch (err) {
      setFormApiError(err.message || "Network error while saving student.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      const res = await fetch(`/api/students/${deleteTarget._id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to delete student.");
      }
      toast.success(`${deleteTarget.fullName} deleted successfully.`);
      setDeleteTarget(null);
      await fetchStudents();
    } catch (err) {
      toast.error(err.message || "Could not delete student.");
    } finally {
      setDeleting(false);
    }
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    departmentFilter !== "All" ||
    statusFilter !== "All";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Student Management
            </h1>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-600/15">
              {students.length}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Manage enrolled students, department assignments, and active statuses.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add Student
        </button>
      </div>

      {/* Provisioned Login Banner */}
      {provisionedCreds ? (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-5 py-3.5 sm:flex-row sm:items-center">
          <div className="text-sm text-emerald-900">
            <span className="font-semibold">Student Portal Account Provisioned:</span>{" "}
            <span className="font-mono-id rounded bg-white px-2 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
              {provisionedCreds.email}
            </span>{" "}
            / Default Password:{" "}
            <span className="font-mono-id rounded bg-white px-2 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
              {provisionedCreds.defaultPassword}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setProvisionedCreds(null)}
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-900"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Search & Filters */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by full name or email..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              aria-label="Filter by Department"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="All">All Departments</option>
              {departmentOptions.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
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
              {STUDENT_STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              onClick={handleResetFilters}
              disabled={!hasActiveFilters}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4" />
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {/* Fetch Error */}
      {fetchError ? (
        <div className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4">
          <div className="flex items-center gap-3 text-sm text-rose-800">
            <AlertCircle className="h-5 w-5 text-rose-600" />
            <span>{fetchError}</span>
          </div>
          <button
            type="button"
            onClick={fetchStudents}
            className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      ) : null}

      {/* Students Table */}
      {loading ? (
        <TableSkeleton rows={6} columns={8} />
      ) : students.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title={
            hasActiveFilters
              ? "No matching students found"
              : "No students registered yet"
          }
          description={
            hasActiveFilters
              ? "Try adjusting your search query, department, or status filters."
              : "Click Add Student to create your first student profile."
          }
          action={
            hasActiveFilters ? (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-4 w-4" />
                Reset Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                Add Student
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
                  <th className="whitespace-nowrap px-4 py-3.5">Student ID</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Full Name</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Email</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Mobile</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Gender</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Department</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Course</th>
                  <th className="whitespace-nowrap px-4 py-3.5">
                    Admission Date
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5">Status</th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((student) => (
                  <tr
                    key={student._id}
                    className="transition-colors hover:bg-slate-50/80"
                  >
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <IdBadge value={student.studentId} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-900">
                      {student.fullName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      {student.email}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      {student.mobile}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      {student.gender}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <DepartmentBadge department={student.department} />
                    </td>
                    <td className="max-w-[210px] truncate px-4 py-3.5 text-slate-600">
                      {student.course}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      {student.admissionDate}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <StatusBadge status={student.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(student)}
                          title="Edit Student"
                          className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(student)}
                          title="Delete Student"
                          className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => !submitting && setModalOpen(false)}
        title={editingStudent ? "Edit Student" : "Add New Student"}
        subtitle={
          editingStudent
            ? "Update student details and enrollment status."
            : "Student ID will be auto-generated upon registration."
        }
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {formApiError ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{formApiError}</span>
            </div>
          ) : null}

          {editingStudent ? (
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Student ID (Read-Only)
              </label>
              <input
                type="text"
                value={editingStudent.studentId}
                readOnly
                disabled
                className="font-mono-id w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm font-semibold text-slate-600"
              />
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Full Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={formData.fullName}
                onChange={(e) => {
                  setFormData((p) => ({ ...p, fullName: e.target.value }));
                  setFieldErrors((p) => ({ ...p, fullName: "" }));
                }}
                placeholder="e.g., Rohan Verma"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${
                  fieldErrors.fullName
                    ? "border-rose-300 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/20"
                    : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                }`}
              />
              {fieldErrors.fullName ? (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.fullName}
                </p>
              ) : null}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Email Address <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => {
                  setFormData((p) => ({ ...p, email: e.target.value }));
                  setFieldErrors((p) => ({ ...p, email: "" }));
                }}
                placeholder="student@college.edu"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${
                  fieldErrors.email
                    ? "border-rose-300 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/20"
                    : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                }`}
              />
              {fieldErrors.email ? (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.email}
                </p>
              ) : null}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Mobile Number (10 digits){" "}
                <span className="text-rose-500">*</span>
              </label>
              <input
                type="tel"
                maxLength={10}
                value={formData.mobile}
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/\D/g, "");
                  setFormData((p) => ({ ...p, mobile: digitsOnly }));
                  setFieldErrors((p) => ({ ...p, mobile: "" }));
                }}
                placeholder="9876543210"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${
                  fieldErrors.mobile
                    ? "border-rose-300 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/20"
                    : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                }`}
              />
              {fieldErrors.mobile ? (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.mobile}
                </p>
              ) : null}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Gender <span className="text-rose-500">*</span>
              </label>
              <select
                value={formData.gender}
                onChange={(e) => {
                  setFormData((p) => ({ ...p, gender: e.target.value }));
                  setFieldErrors((p) => ({ ...p, gender: "" }));
                }}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {GENDER_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Department <span className="text-rose-500">*</span>
              </label>
              <select
                value={formData.department}
                onChange={(e) => handleDepartmentChange(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {departmentOptions.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Course <span className="text-rose-500">*</span>
              </label>
              {modalCourseOptions.length > 0 ? (
                <select
                  value={formData.course}
                  onChange={(e) => {
                    setFormData((p) => ({ ...p, course: e.target.value }));
                    setFieldErrors((p) => ({ ...p, course: "" }));
                  }}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${
                    fieldErrors.course
                      ? "border-rose-300 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/20"
                      : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                  }`}
                >
                  <option value="">Select a course</option>
                  {modalCourseOptions.map((courseName) => (
                    <option key={courseName} value={courseName}>
                      {courseName}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={formData.course}
                  onChange={(e) => {
                    setFormData((p) => ({ ...p, course: e.target.value }));
                    setFieldErrors((p) => ({ ...p, course: "" }));
                  }}
                  placeholder="Enter course name (no courses in catalog yet)"
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${
                    fieldErrors.course
                      ? "border-rose-300 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/20"
                      : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                  }`}
                />
              )}
              {usingCourseFallback ? (
                <p className="mt-1 text-xs text-slate-500">
                  No courses under {formData.department}; showing all catalog courses.
                </p>
              ) : null}
              {fieldErrors.course ? (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.course}
                </p>
              ) : null}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Admission Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                value={formData.admissionDate}
                onChange={(e) => {
                  setFormData((p) => ({ ...p, admissionDate: e.target.value }));
                  setFieldErrors((p) => ({ ...p, admissionDate: "" }));
                }}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${
                  fieldErrors.admissionDate
                    ? "border-rose-300 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/20"
                    : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                }`}
              />
              {fieldErrors.admissionDate ? (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.admissionDate}
                </p>
              ) : null}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, status: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {STUDENT_STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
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
              ) : editingStudent ? (
                "Update Student"
              ) : (
                "Create Student"
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        isLoading={deleting}
        title="Delete Student"
        message={
          deleteTarget
            ? `Are you sure you want to remove ${deleteTarget.fullName} (${deleteTarget.studentId})? This will also remove their attendance entries.`
            : ""
        }
      />
    </div>
  );
}
