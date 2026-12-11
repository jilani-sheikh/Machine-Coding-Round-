"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  RotateCcw,
  Pencil,
  Trash2,
  BookOpen,
  Loader2,
  AlertCircle,
} from "lucide-react";
import Modal from "@/components/Modal";
import ConfirmDialog from "@/components/ConfirmDialog";
import EmptyState from "@/components/EmptyState";
import { TableSkeleton } from "@/components/TableSkeleton";
import { IdBadge, DepartmentBadge } from "@/components/Badge";
import { useToast } from "@/components/ToastProvider";
import {
  DURATION_SUGGESTIONS,
  STANDARD_DEPARTMENTS,
  formatCurrency,
} from "@/lib/constants";

const EMPTY_FORM = {
  courseName: "",
  courseCode: "",
  department: "CSE",
  duration: "4 Years",
  courseFees: "100000",
};

export default function CoursesPage() {
  const toast = useToast();

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

  // Search & Filter
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("All");

  // Modal & Form
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formApiError, setFormApiError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Delete Confirmation
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCourses = useCallback(async () => {
    try {
      setLoading(true);
      setFetchError("");
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (departmentFilter !== "All") params.set("department", departmentFilter);

      const res = await fetch(`/api/courses?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to fetch courses.");
      }
      setCourses(json.courses || []);
    } catch (err) {
      setFetchError(err.message || "Unable to load courses.");
    } finally {
      setLoading(false);
    }
  }, [search, departmentFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCourses();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchCourses]);

  const departmentOptions = useMemo(() => {
    const set = new Set(STANDARD_DEPARTMENTS);
    courses.forEach((c) => c.department && set.add(c.department));
    return Array.from(set);
  }, [courses]);

  const openAddModal = () => {
    setEditingCourse(null);
    setFormData({
      courseName: "",
      courseCode: "",
      department: departmentOptions[0] || "CSE",
      duration: "4 Years",
      courseFees: "",
    });
    setFieldErrors({});
    setFormApiError("");
    setModalOpen(true);
  };

  const openEditModal = (course) => {
    setEditingCourse(course);
    setFormData({
      courseName: course.courseName || "",
      courseCode: course.courseCode || "",
      department: course.department || "CSE",
      duration: course.duration || "",
      courseFees: String(course.courseFees ?? 0),
    });
    setFieldErrors({});
    setFormApiError("");
    setModalOpen(true);
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.courseName.trim()) {
      errors.courseName = "Course name is required.";
    }
    if (!formData.courseCode.trim()) {
      errors.courseCode = "Course code is required.";
    }
    if (!formData.department.trim()) {
      errors.department = "Department is required.";
    }
    if (!formData.duration.trim()) {
      errors.duration = "Duration is required.";
    }

    const fees = Number(formData.courseFees);
    if (formData.courseFees === "" || Number.isNaN(fees)) {
      errors.courseFees = "Course fees are required.";
    } else if (fees < 0) {
      errors.courseFees = "Course fees cannot be negative.";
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
      const isEdit = Boolean(editingCourse);
      const url = isEdit
        ? `/api/courses/${editingCourse._id}`
        : "/api/courses";
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          courseCode: formData.courseCode.trim().toUpperCase(),
          courseFees: Number(formData.courseFees),
        }),
      });
      const json = await res.json();

      if (!res.ok) {
        if (
          res.status === 400 &&
          json.error?.toLowerCase().includes("course code")
        ) {
          setFieldErrors((prev) => ({ ...prev, courseCode: json.error }));
        }
        setFormApiError(json.error || "Failed to save course.");
        return;
      }

      toast.success(
        isEdit ? "Course updated successfully." : "Course created successfully."
      );
      setModalOpen(false);
      await fetchCourses();
    } catch (err) {
      setFormApiError(err.message || "Network error while saving course.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      const res = await fetch(`/api/courses/${deleteTarget._id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to delete course.");
      }
      toast.success(`${deleteTarget.courseName} deleted successfully.`);
      setDeleteTarget(null);
      await fetchCourses();
    } catch (err) {
      toast.error(err.message || "Could not delete course.");
    } finally {
      setDeleting(false);
    }
  };

  const hasActiveFilters = Boolean(search.trim()) || departmentFilter !== "All";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Course Management
            </h1>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-600/15">
              {courses.length}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Configure academic programs, course codes, durations, and fee structures.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add Course
        </button>
      </div>

      {/* Search & Filter */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by course name or code..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="md:col-span-4">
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
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setDepartmentFilter("All");
              }}
              disabled={!hasActiveFilters}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Error Banner */}
      {fetchError ? (
        <div className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4">
          <div className="flex items-center gap-3 text-sm text-rose-800">
            <AlertCircle className="h-5 w-5 text-rose-600" />
            <span>{fetchError}</span>
          </div>
          <button
            type="button"
            onClick={fetchCourses}
            className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      ) : null}

      {/* Table */}
      {loading ? (
        <TableSkeleton rows={5} columns={7} />
      ) : courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={
            hasActiveFilters
              ? "No matching courses found"
              : "No courses created yet"
          }
          description={
            hasActiveFilters
              ? "Try clearing your search or department filter."
              : "Add your first academic course to start enrolling students."
          }
          action={
            hasActiveFilters ? (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setDepartmentFilter("All");
                }}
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
                Add Course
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
                  <th className="whitespace-nowrap px-4 py-3.5">Course ID</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Course Name</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Course Code</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Department</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Duration</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Course Fees</th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {courses.map((course) => (
                  <tr
                    key={course._id}
                    className="transition-colors hover:bg-slate-50/80"
                  >
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <IdBadge value={course.courseId} />
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-900">
                      {course.courseName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span className="font-mono-id rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-600/20">
                        {course.courseCode}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <DepartmentBadge department={course.department} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      {course.duration}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-slate-900">
                      {formatCurrency(course.courseFees)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(course)}
                          title="Edit Course"
                          className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(course)}
                          title="Delete Course"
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
        title={editingCourse ? "Edit Course" : "Add New Course"}
        subtitle={
          editingCourse
            ? "Update academic program details and fees."
            : "Course ID will be auto-generated upon creation."
        }
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {formApiError ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{formApiError}</span>
            </div>
          ) : null}

          {editingCourse ? (
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Course ID (Read-Only)
              </label>
              <input
                type="text"
                value={editingCourse.courseId}
                readOnly
                disabled
                className="font-mono-id w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm font-semibold text-slate-600"
              />
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Course Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={formData.courseName}
                onChange={(e) => {
                  setFormData((p) => ({ ...p, courseName: e.target.value }));
                  setFieldErrors((p) => ({ ...p, courseName: "" }));
                }}
                placeholder="e.g., B.Tech Computer Science & Engineering"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${
                  fieldErrors.courseName
                    ? "border-rose-300 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/20"
                    : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                }`}
              />
              {fieldErrors.courseName ? (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.courseName}
                </p>
              ) : null}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Course Code <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={formData.courseCode}
                onChange={(e) => {
                  setFormData((p) => ({
                    ...p,
                    courseCode: e.target.value.toUpperCase(),
                  }));
                  setFieldErrors((p) => ({ ...p, courseCode: "" }));
                }}
                placeholder="e.g., CSE101"
                className={`font-mono-id w-full rounded-xl border px-3.5 py-2.5 text-sm uppercase focus:outline-none focus:ring-2 ${
                  fieldErrors.courseCode
                    ? "border-rose-300 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/20"
                    : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                }`}
              />
              {fieldErrors.courseCode ? (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.courseCode}
                </p>
              ) : null}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Department <span className="text-rose-500">*</span>
              </label>
              <select
                value={formData.department}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, department: e.target.value }))
                }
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
                Duration <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                list="duration-suggestions"
                value={formData.duration}
                onChange={(e) => {
                  setFormData((p) => ({ ...p, duration: e.target.value }));
                  setFieldErrors((p) => ({ ...p, duration: "" }));
                }}
                placeholder="e.g., 4 Years"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${
                  fieldErrors.duration
                    ? "border-rose-300 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/20"
                    : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                }`}
              />
              <datalist id="duration-suggestions">
                {DURATION_SUGGESTIONS.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
              {fieldErrors.duration ? (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.duration}
                </p>
              ) : null}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Course Fees (₹) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                step="100"
                value={formData.courseFees}
                onChange={(e) => {
                  setFormData((p) => ({ ...p, courseFees: e.target.value }));
                  setFieldErrors((p) => ({ ...p, courseFees: "" }));
                }}
                placeholder="e.g., 125000"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${
                  fieldErrors.courseFees
                    ? "border-rose-300 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/20"
                    : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                }`}
              />
              {fieldErrors.courseFees ? (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.courseFees}
                </p>
              ) : null}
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
              ) : editingCourse ? (
                "Update Course"
              ) : (
                "Create Course"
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
        title="Delete Course"
        message={
          deleteTarget
            ? `Are you sure you want to delete ${deleteTarget.courseName} (${deleteTarget.courseCode})?`
            : ""
        }
      />
    </div>
  );
}
