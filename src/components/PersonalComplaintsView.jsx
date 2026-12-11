"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  MessageSquareWarning,
  Loader2,
  AlertCircle,
  RotateCcw,
} from "lucide-react";
import Modal from "@/components/Modal";
import EmptyState from "@/components/EmptyState";
import { TableSkeleton } from "@/components/TableSkeleton";
import { ComplaintStatusBadge, IdBadge } from "@/components/Badge";
import { useToast } from "@/components/ToastProvider";
import { COMPLAINT_CATEGORIES, COMPLAINT_STATUSES } from "@/lib/constants";

const EMPTY_FORM = {
  category: "Academics",
  subject: "",
  description: "",
};

export default function PersonalComplaintsView({
  title = "Complaints & Support",
  subtitle = "Submit academic or facility complaints and track admin resolution remarks.",
}) {
  const toast = useToast();

  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formApiError, setFormApiError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchComplaints = useCallback(async () => {
    try {
      setLoading(true);
      setFetchError("");
      const params = new URLSearchParams();
      if (statusFilter !== "All") params.set("status", statusFilter);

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
  }, [statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchComplaints();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchComplaints]);

  const openModal = () => {
    setFormData(EMPTY_FORM);
    setFieldErrors({});
    setFormApiError("");
    setModalOpen(true);
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.category) errors.category = "Category is required.";
    if (!formData.subject.trim()) errors.subject = "Subject is required.";
    if (!formData.description.trim()) {
      errors.description = "Description is required.";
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
      const res = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormApiError(json.error || "Failed to submit complaint.");
        return;
      }

      toast.success("Complaint submitted successfully.");
      setModalOpen(false);
      await fetchComplaints();
    } catch (err) {
      setFormApiError(err.message || "Network error submitting complaint.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {title}
            </h1>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-600/15">
              {complaints.length}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        </div>

        <button
          type="button"
          onClick={openModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Raise Complaint
        </button>
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          {["All", ...COMPLAINT_STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === st
                  ? "bg-indigo-600 text-white shadow-2xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {statusFilter !== "All" ? (
          <button
            type="button"
            onClick={() => setStatusFilter("All")}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        ) : null}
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
        <TableSkeleton rows={4} columns={6} />
      ) : complaints.length === 0 ? (
        <EmptyState
          icon={MessageSquareWarning}
          title={
            statusFilter !== "All"
              ? `No ${statusFilter} complaints`
              : "No complaints submitted yet"
          }
          description={
            statusFilter !== "All"
              ? "Try switching back to All to view your complaint history."
              : "Use the Raise Complaint button whenever you need assistance from Administration."
          }
          action={
            statusFilter !== "All" ? (
              <button
                type="button"
                onClick={() => setStatusFilter("All")}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Show All
              </button>
            ) : (
              <button
                type="button"
                onClick={openModal}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                Raise Complaint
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
                  <th className="whitespace-nowrap px-4 py-3.5">ID</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Subject &amp; Details</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Resolution Remark</th>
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
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                        {item.category}
                      </span>
                    </td>
                    <td className="max-w-md px-4 py-4">
                      <p className="font-semibold text-slate-900">
                        {item.subject}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        {item.description}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <ComplaintStatusBadge status={item.status} />
                    </td>
                    <td className="max-w-xs px-4 py-4 text-xs leading-5 text-slate-600">
                      {item.resolutionRemark ? (
                        item.resolutionRemark
                      ) : (
                        <span className="italic text-slate-400">
                          Awaiting admin response
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Raise Complaint Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => !submitting && setModalOpen(false)}
        title="Raise a Complaint"
        subtitle="Your complaint will be routed directly to the College Administration team."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {formApiError ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{formApiError}</span>
            </div>
          ) : null}

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Category <span className="text-rose-500">*</span>
            </label>
            <select
              value={formData.category}
              onChange={(e) =>
                setFormData((p) => ({ ...p, category: e.target.value }))
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              {COMPLAINT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Subject <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={formData.subject}
              onChange={(e) => {
                setFormData((p) => ({ ...p, subject: e.target.value }));
                setFieldErrors((p) => ({ ...p, subject: "" }));
              }}
              placeholder="Brief summary of the issue"
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${
                fieldErrors.subject
                  ? "border-rose-300 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/20"
                  : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
              }`}
            />
            {fieldErrors.subject ? (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.subject}
              </p>
            ) : null}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Description <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={4}
              value={formData.description}
              onChange={(e) => {
                setFormData((p) => ({ ...p, description: e.target.value }));
                setFieldErrors((p) => ({ ...p, description: "" }));
              }}
              placeholder="Provide detailed context, dates, or room/course info..."
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${
                fieldErrors.description
                  ? "border-rose-300 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/20"
                  : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
              }`}
            />
            {fieldErrors.description ? (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.description}
              </p>
            ) : null}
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
                  Submitting...
                </>
              ) : (
                "Submit Complaint"
              )}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
