"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ClipboardCheck,
  Eye,
  RefreshCw,
  AlertCircle,
  MessageSquareText,
} from "lucide-react";
import Modal from "@/components/Modal";
import EmptyState from "@/components/EmptyState";
import { TableSkeleton } from "@/components/TableSkeleton";
import { DepartmentBadge, IdBadge } from "@/components/Badge";

export default function StudentCheckedPapersPage() {
  const [evaluations, setEvaluations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedPaper, setSelectedPaper] = useState(null);

  const fetchPapers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await fetch("/api/student/evaluations", {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to load checked papers.");
      }
      setEvaluations(json.evaluations || []);
    } catch (err) {
      setError(err.message || "Unable to fetch checked papers.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/student/evaluations", { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || "Failed to load checked papers.");
        }
        if (!cancelled) {
          setEvaluations(json.evaluations || []);
          setError("");
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || "Unable to fetch checked papers.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const selectedPct =
    selectedPaper && selectedPaper.totalMaxMarks > 0
      ? Math.round(
          (selectedPaper.totalObtainedMarks / selectedPaper.totalMaxMarks) * 100
        )
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Checked Papers &amp; Question-Wise Marks
            </h1>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-600/15">
              {evaluations.length}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Inspect detailed question-by-question marks, evaluator remarks, and overall exam feedback.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchPapers}
          disabled={loading}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {error ? (
        <div className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4">
          <div className="flex items-center gap-3 text-sm text-rose-800">
            <AlertCircle className="h-5 w-5 text-rose-600" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={fetchPapers}
            className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      ) : null}

      {loading ? (
        <TableSkeleton rows={4} columns={7} />
      ) : evaluations.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No checked papers available"
          description="When faculty publish graded papers for your account, they will appear here."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3.5">Eval ID</th>
                  <th className="px-4 py-3.5">Exam Title &amp; Course</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Department</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Exam Date</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Evaluated By</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Score</th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">
                    Action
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
                      <td className="whitespace-nowrap px-4 py-4">
                        <IdBadge value={ev.evaluationId} />
                      </td>
                      <td className="max-w-xs px-4 py-4">
                        <p className="font-semibold text-slate-900">
                          {ev.examTitle}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {ev.course} • {ev.questions?.length || 0} Questions
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <DepartmentBadge department={ev.department} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                        {ev.examDate}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-slate-700">
                        {ev.facultyId?.fullName || "Faculty"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <span className="font-bold text-slate-900">
                          {ev.totalObtainedMarks} / {ev.totalMaxMarks}
                        </span>
                        <span className="ml-1.5 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                          {pct}%
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedPaper(ev)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-indigo-700"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View Checked Paper
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Question-by-Question Evaluation Detail Modal */}
      <Modal
        isOpen={Boolean(selectedPaper)}
        onClose={() => setSelectedPaper(null)}
        title={
          selectedPaper
            ? `${selectedPaper.examTitle} (${selectedPaper.evaluationId})`
            : "Checked Paper"
        }
        subtitle={
          selectedPaper
            ? `${selectedPaper.course} • Exam Date: ${selectedPaper.examDate}${
                selectedPaper.facultyId?.fullName
                  ? ` • Evaluated by ${selectedPaper.facultyId.fullName}`
                  : ""
              }`
            : ""
        }
        maxWidth="max-w-4xl"
      >
        {selectedPaper ? (
          <div className="space-y-5">
            {/* Total Score Summary Banner */}
            <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/90 via-white to-emerald-50/70 p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Total Obtained Score
                  </p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    {selectedPaper.totalObtainedMarks}{" "}
                    <span className="text-base font-medium text-slate-500">
                      / {selectedPaper.totalMaxMarks} Marks
                    </span>
                  </p>
                </div>

                <div className="text-right">
                  <span
                    className={`inline-flex rounded-full px-3.5 py-1 text-sm font-bold ${
                      selectedPct >= 75
                        ? "bg-emerald-100 text-emerald-800"
                        : selectedPct >= 40
                        ? "bg-indigo-100 text-indigo-800"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {selectedPct}%
                  </span>
                </div>
              </div>

              <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                <div
                  className={`h-full rounded-full ${
                    selectedPct >= 75
                      ? "bg-emerald-500"
                      : selectedPct >= 40
                      ? "bg-indigo-600"
                      : "bg-rose-500"
                  }`}
                  style={{ width: `${Math.min(selectedPct, 100)}%` }}
                />
              </div>

              {selectedPaper.overallFeedback ? (
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-white/90 px-4 py-3 text-sm text-slate-700">
                  <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Overall Faculty Feedback
                    </p>
                    <p className="mt-0.5 leading-6">
                      {selectedPaper.overallFeedback}
                    </p>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Question-by-Question Breakdown */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Question-by-Question Breakdown (
                {selectedPaper.questions?.length || 0})
              </h3>

              {(selectedPaper.questions || []).map((q, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex rounded-lg bg-slate-900 px-2.5 py-0.5 text-xs font-bold text-white">
                        Q{q.questionNumber}
                      </span>
                      <p className="text-sm font-semibold text-slate-900">
                        {q.questionText}
                      </p>
                    </div>

                    <span className="shrink-0 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 ring-1 ring-indigo-600/15">
                      {q.marksObtained} / {q.maxMarks} Marks
                    </span>
                  </div>

                  <div className="mt-3 space-y-2.5 text-sm">
                    <div className="rounded-lg bg-slate-50 px-3.5 py-2.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Your Answer
                      </p>
                      <p className="mt-1 leading-6 text-slate-700">
                        {q.studentAnswer}
                      </p>
                    </div>

                    {q.remarks ? (
                      <div className="rounded-lg border border-amber-200/70 bg-amber-50/60 px-3.5 py-2.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">
                          Faculty Remark
                        </p>
                        <p className="mt-0.5 text-xs leading-5 text-amber-900">
                          {q.remarks}
                        </p>
                      </div>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
