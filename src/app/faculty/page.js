"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  RotateCcw,
  Pencil,
  Trash2,
  Users,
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
  DESIGNATION_OPTIONS,
  EMAIL_REGEX,
  STANDARD_DEPARTMENTS,
  TEN_DIGIT_REGEX,
} from "@/lib/constants";

const EMPTY_FORM = {
  fullName: "",
  email: "",
  phone: "",
  department: "CSE",
  designation: "Professor",
  experience: "0",
};

export default function FacultyPage() {
  const toast = useToast();

  const [facultyList, setFacultyList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

  // Search & Filter
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("All");

  // Modal & Form
  const [modalOpen, setModalOpen] = useState(false);
  const [editingFaculty, setEditingFaculty] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formApiError, setFormApiError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Delete Confirmation
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [provisionedCreds, setProvisionedCreds] = useState(null);

  const fetchFaculty = useCallback(async () => {
    try {
      setLoading(true);
      setFetchError("");
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (departmentFilter !== "All") params.set("department", departmentFilter);

      const res = await fetch(`/api/faculty?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to fetch faculty records.");
      }
      setFacultyList(json.faculty || []);
    } catch (err) {
      setFetchError(err.message || "Unable to load faculty records.");
    } finally {
      setLoading(false);
    }
  }, [search, departmentFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchFaculty();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchFaculty]);

  const departmentOptions = useMemo(() => {
    const set = new Set(STANDARD_DEPARTMENTS);
    facultyList.forEach((f) => f.department && set.add(f.department));
    return Array.from(set);
  }, [facultyList]);

  const openAddModal = () => {
    setEditingFaculty(null);
    setFormData({
      fullName: "",
      email: "",
      phone: "",
      department: departmentOptions[0] || "CSE",
      designation: DESIGNATION_OPTIONS[0],
      experience: "0",
    });
    setFieldErrors({});
    setFormApiError("");
    setModalOpen(true);
  };

  const openEditModal = (member) => {
    setEditingFaculty(member);
    setFormData({
      fullName: member.fullName || "",
      email: member.email || "",
      phone: member.phone || "",
      department: member.department || "CSE",
      designation: member.designation || DESIGNATION_OPTIONS[0],
      experience: String(member.experience ?? 0),
    });
    setFieldErrors({});
    setFormApiError("");
    setModalOpen(true);
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.fullName.trim()) errors.fullName = "Full name is required.";
    if (!formData.email.trim()) {
      errors.email = "Email address is required.";
    } else if (!EMAIL_REGEX.test(formData.email.trim())) {
      errors.email = "Please enter a valid email address.";
    }

    if (!formData.phone.trim()) {
      errors.phone = "Phone number is required.";
    } else if (!TEN_DIGIT_REGEX.test(formData.phone.trim())) {
      errors.phone = "Phone number must be exactly 10 digits.";
    }

    if (!formData.department.trim()) errors.department = "Department is required.";
    if (!formData.designation) errors.designation = "Designation is required.";

    const exp = Number(formData.experience);
    if (formData.experience === "" || Number.isNaN(exp)) {
      errors.experience = "Experience is required.";
    } else if (exp < 0) {
      errors.experience = "Experience cannot be negative.";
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
      const isEdit = Boolean(editingFaculty);
      const url = isEdit
        ? `/api/faculty/${editingFaculty._id}`
        : "/api/faculty";
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          experience: Number(formData.experience),
        }),
      });
      const json = await res.json();

      if (!res.ok) {
        if (res.status === 400 && json.error?.toLowerCase().includes("email")) {
          setFieldErrors((prev) => ({ ...prev, email: json.error }));
        }
        setFormApiError(json.error || "Failed to save faculty record.");
        return;
      }

      if (!isEdit && json.provisionedCredentials) {
        setProvisionedCreds(json.provisionedCredentials);
        toast.success(
          `Faculty added! Login: ${json.provisionedCredentials.email} / ${json.provisionedCredentials.defaultPassword}`,
          7000
        );
      } else {
        toast.success(
          isEdit
            ? "Faculty member updated successfully."
            : "Faculty member added successfully."
        );
      }
      setModalOpen(false);
      await fetchFaculty();
    } catch (err) {
      setFormApiError(err.message || "Network error while saving faculty.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      const res = await fetch(`/api/faculty/${deleteTarget._id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to delete faculty member.");
      }
      toast.success(`${deleteTarget.fullName} deleted successfully.`);
      setDeleteTarget(null);
      await fetchFaculty();
    } catch (err) {
      toast.error(err.message || "Could not delete faculty member.");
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
              Faculty Management
            </h1>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-600/15">
              {facultyList.length}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Manage professors, lecturers, department allocations, and teaching experience.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add Faculty
        </button>
      </div>

      {/* Provisioned Login Banner */}
      {provisionedCreds ? (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-5 py-3.5 sm:flex-row sm:items-center">
          <div className="text-sm text-emerald-900">
            <span className="font-semibold">Faculty Portal Account Provisioned:</span>{" "}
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

      {/* Search & Filter */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search faculty by full name..."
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

      {/* Error State */}
      {fetchError ? (
        <div className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4">
          <div className="flex items-center gap-3 text-sm text-rose-800">
            <AlertCircle className="h-5 w-5 text-rose-600" />
            <span>{fetchError}</span>
          </div>
          <button
            type="button"
            onClick={fetchFaculty}
            className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      ) : null}

      {/* Table */}
      {loading ? (
        <TableSkeleton rows={5} columns={7} />
      ) : facultyList.length === 0 ? (
        <EmptyState
          icon={Users}
          title={
            hasActiveFilters
              ? "No matching faculty members"
              : "No faculty members added yet"
          }
          description={
            hasActiveFilters
              ? "Try clearing your search or department filter."
              : "Add your first faculty member to build the department roster."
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
                Add Faculty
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
                  <th className="whitespace-nowrap px-4 py-3.5">Faculty ID</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Full Name</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Email</th>
                  <th className="whitespace-nowrap px-4 py-3.5">
                    Phone Number
                  </th>
                  <th className="whitespace-nowrap px-4 py-3.5">Department</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Designation</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Experience</th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {facultyList.map((member) => (
                  <tr
                    key={member._id}
                    className="transition-colors hover:bg-slate-50/80"
                  >
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <IdBadge value={member.facultyId} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-900">
                      {member.fullName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      {member.email}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      {member.phone}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <DepartmentBadge department={member.department} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-700">
                      {member.designation}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      {member.experience}{" "}
                      {Number(member.experience) === 1 ? "year" : "years"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(member)}
                          title="Edit Faculty"
                          className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(member)}
                          title="Delete Faculty"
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
        title={editingFaculty ? "Edit Faculty Member" : "Add Faculty Member"}
        subtitle={
          editingFaculty
            ? "Update faculty profile and designation details."
            : "Faculty ID will be auto-generated upon creation."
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

          {editingFaculty ? (
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Faculty ID (Read-Only)
              </label>
              <input
                type="text"
                value={editingFaculty.facultyId}
                readOnly
                disabled
                className="font-mono-id w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm font-semibold text-slate-600"
              />
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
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
                placeholder="e.g., Dr. Aarav Sharma"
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
                placeholder="faculty@college.edu"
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
                Phone Number (10 digits) <span className="text-rose-500">*</span>
              </label>
              <input
                type="tel"
                maxLength={10}
                value={formData.phone}
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/\D/g, "");
                  setFormData((p) => ({ ...p, phone: digitsOnly }));
                  setFieldErrors((p) => ({ ...p, phone: "" }));
                }}
                placeholder="9876543210"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${
                  fieldErrors.phone
                    ? "border-rose-300 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/20"
                    : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                }`}
              />
              {fieldErrors.phone ? (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.phone}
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
                Designation <span className="text-rose-500">*</span>
              </label>
              <select
                value={formData.designation}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, designation: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {DESIGNATION_OPTIONS.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Experience (Years) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={formData.experience}
                onChange={(e) => {
                  setFormData((p) => ({ ...p, experience: e.target.value }));
                  setFieldErrors((p) => ({ ...p, experience: "" }));
                }}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${
                  fieldErrors.experience
                    ? "border-rose-300 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/20"
                    : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                }`}
              />
              {fieldErrors.experience ? (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.experience}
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
              ) : editingFaculty ? (
                "Update Faculty"
              ) : (
                "Create Faculty"
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        isLoading={deleting}
        title="Delete Faculty Member"
        message={
          deleteTarget
            ? `Are you sure you want to remove ${deleteTarget.fullName} (${deleteTarget.facultyId})?`
            : ""
        }
      />
    </div>
  );
}
