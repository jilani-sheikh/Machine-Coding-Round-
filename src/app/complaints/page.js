"use client";

import { useCallback, useEffect, useState } from "react";
import {
  MessageSquareWarning,
  Search,
  RotateCcw,
  SlidersHorizontal,
  Loader2,
  AlertCircle,
} from "lucide-react";
import Modal from "@/components/Modal";
import EmptyState from "@/components/EmptyState";
import { TableSkeleton } from "@/components/TableSkeleton";
import {
  ComplaintStatusBadge,
  DepartmentBadge,
  IdBadge,
  RoleBadge,
} from "@/components/Badge";
import { useToast } from "@/components/ToastProvider";
import { COMPLAINT_STATUSES, STANDARD_DEPARTMENTS } from "@/lib/constants";

export default function AdminComplaintsPage() {
  const toast = useToast();

  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

  // Filters
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("All");
  const [departmentFilter, setDepartmentFilter] = useState("All");

  // Manage modal
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [nextStatus, setNextStatus] = useState("Pending");
  const [resolutionRemark, setResolutionRemark] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchComplaints = useCallback(async () => {
    try {
      setLoading(true);
      setFetchError("");
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (roleFilter !== "all") params.set("role", roleFilter);
      if (statusFilter !== "All") params.set("status", statusFilter);
      if (departmentFilter !== "All") {
        params.set("department", departmentFilter);
      }

      const res = await fetch(`/api/complaints?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to load complaints.");
      }
      setComplaints(json.complaints || []);
    } catch (err) {
      setFetchError(err.message || "Unable to fetch complaints.");
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, statusFilter, departmentFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchComplaints();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchComplaints]);

  const openManageModal = (complaint) => {
    setSelectedComplaint(complaint);
    setNextStatus(complaint.status || "Pending");
    setResolutionRemark(complaint.resolutionRemark || "");
  };

  const handleUpdateComplaint = async (e) => {
    e.preventDefault();
    if (!selectedComplaint) return;

    try {
      setSaving(true);
      const res = await fetch("/api/complaints", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selectedComplaint._id,
          status: nextStatus,
          resolutionRemark,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to update complaint.");
      }
      toast.success(
        `${selectedComplaint.complaintId} updated to ${nextStatus}.`
      );
      setSelectedComplaint(null);
      await fetchComplaints();
    } catch (err) {
      toast.error(err.message || "Could not update complaint.");
    } finally {
      setSaving(false);
    }
  };

  const handleResetFilters = () => {
    setSearch("");
    setRoleFilter("all");
    setStatusFilter("All");
    setDepartmentFilter("All");
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    roleFilter !== "all" ||
    statusFilter !== "All" ||
    departmentFilter !== "All";

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Complaints Management
          </h1>
          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-600/15">
            {complaints.length}
          </span>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Review student and faculty complaints, update resolution status, and publish remarks.
        </p>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, subject, or raiser..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              aria-label="Filter by Role"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="all">All Roles</option>
              <option value="student">Student</option>
              <option value="faculty">Faculty</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by Status"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="All">All Statuses</option>
              {COMPLAINT_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              aria-label="Filter by Department"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="All">All Depts</option>
              {STANDARD_DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              onClick={handleResetFilters}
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
            onClick={fetchComplaints}
            className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      ) : null}

      {loading ? (
        <TableSkeleton rows={5} columns={7} />
      ) : complaints.length === 0 ? (
        <EmptyState
          icon={MessageSquareWarning}
          title={
            hasActiveFilters
              ? "No matching complaints"
              : "No complaints recorded"
          }
          description={
            hasActiveFilters
              ? "Adjust your role, status, or department filters to see more complaints."
              : "Complaints submitted by students and faculty will appear here."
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
            ) : null
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3.5">ID</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Raised By</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Department</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Subject &amp; Remark</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Status</th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {complaints.map((item) => (
                  <tr
                    key={item._id}
                    className="align-top transition-colors hover:bg-slate-50/80"
                  >
                    <td className="whitespace-nowrap px-4 py-4">
                      <IdBadge value={item.complaintId} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <p className="font-medium text-slate-900">
                        {item.raisedByName}
                      </p>
                      <div className="mt-1">
                        <RoleBadge role={item.raisedByRole} />
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <DepartmentBadge department={item.department} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                        {item.category}
                      </span>
                    </td>
                    <td className="max-w-md px-4 py-4">
                      <p className="font-semibold text-slate-900">
                        {item.subject}
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                        {item.description}
                      </p>
                      {item.resolutionRemark ? (
                        <p className="mt-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 ring-1 ring-slate-200/70">
                          <span className="font-semibold">Remark:</span>{" "}
                          {item.resolutionRemark}
                        </p>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <ComplaintStatusBadge status={item.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => openManageModal(item)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5" />
                        Update Status
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Manage Complaint Modal */}
      <Modal
        isOpen={Boolean(selectedComplaint)}
        onClose={() => !saving && setSelectedComplaint(null)}
        title={
          selectedComplaint
            ? `Manage Complaint ${selectedComplaint.complaintId}`
            : "Manage Complaint"
        }
        subtitle={
          selectedComplaint
            ? `Raised by ${selectedComplaint.raisedByName} (${selectedComplaint.department})`
            : ""
        }
        maxWidth="max-w-lg"
      >
        {selectedComplaint ? (
          <form onSubmit={handleUpdateComplaint} className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {selectedComplaint.category}
                </span>
                <RoleBadge role={selectedComplaint.raisedByRole} />
              </div>
              <p className="mt-2 text-sm font-semibold text-slate-900">
                {selectedComplaint.subject}
              </p>
              <p className="mt-1.5 text-sm leading-6 text-slate-600">
                {selectedComplaint.description}
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Complaint Status
              </label>
              <select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {COMPLAINT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Resolution Remark
              </label>
              <textarea
                rows={3}
                value={resolutionRemark}
                onChange={(e) => setResolutionRemark(e.target.value)}
                placeholder="Explain action taken, next steps, or reason for hold..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setSelectedComplaint(null)}
                disabled={saving}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Update"
                )}
              </button>
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}
