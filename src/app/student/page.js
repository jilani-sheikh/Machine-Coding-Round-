"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  ClipboardCheck,
  MessageSquareWarning,
  Clock,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  BookOpen,
} from "lucide-react";
import {
  ComplaintStatusBadge,
  DepartmentBadge,
  IdBadge,
  StatusBadge,
} from "@/components/Badge";
import EmptyState from "@/components/EmptyState";

export default function StudentDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await fetch("/api/student/dashboard", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to load student dashboard.");
      }
      setData(json);
    } catch (err) {
      setError(err.message || "Unable to load student dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/student/dashboard", { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || "Failed to load student dashboard.");
        }
        if (!cancelled) {
          setData(json);
          setError("");
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || "Unable to load student dashboard.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const profile = data?.profile;
  const kpis = data?.kpis || {
    attendancePercentage: 0,
    presentCount: 0,
    totalClasses: 0,
    checkedPapersCount: 0,
    totalComplaintsCount: 0,
    openComplaintsCount: 0,
  };
  const recentEvaluations = data?.recentEvaluations || [];
  const recentComplaints = data?.recentComplaints || [];

  const cards = [
    {
      label: "Attendance Percentage",
      value: `${kpis.attendancePercentage}%`,
      sublabel: `${kpis.presentCount} / ${kpis.totalClasses} classes present`,
      icon: CalendarCheck,
      iconBg: "bg-emerald-50 text-emerald-600 ring-emerald-600/15",
      href: "/student/attendance",
    },
    {
      label: "Checked Papers",
      value: kpis.checkedPapersCount,
      sublabel: "Evaluated exam scripts",
      icon: ClipboardCheck,
      iconBg: "bg-indigo-50 text-indigo-600 ring-indigo-600/15",
      href: "/student/papers",
    },
    {
      label: "Total Complaints",
      value: kpis.totalComplaintsCount,
      sublabel: "All submitted requests",
      icon: MessageSquareWarning,
      iconBg: "bg-sky-50 text-sky-600 ring-sky-600/15",
      href: "/student/complaints",
    },
    {
      label: "Pending / On-Hold",
      value: kpis.openComplaintsCount,
      sublabel: "Awaiting resolution",
      icon: Clock,
      iconBg: "bg-amber-50 text-amber-600 ring-amber-600/15",
      href: "/student/complaints",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {profile ? `Welcome, ${profile.fullName}` : "Student Dashboard"}
            </h1>
            {profile?.studentId ? <IdBadge value={profile.studentId} /> : null}
            {profile?.status ? <StatusBadge status={profile.status} /> : null}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-500">
            {profile?.department ? (
              <DepartmentBadge department={profile.department} />
            ) : null}
            <span>{profile?.course || "Loading academic profile..."}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchDashboard}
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
            onClick={fetchDashboard}
            className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      ) : null}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading
          ? Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />
                <div className="mt-4 h-8 w-16 animate-pulse rounded bg-slate-200" />
                <div className="mt-2 h-3 w-32 animate-pulse rounded bg-slate-100" />
              </div>
            ))
          : cards.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.label}
                  href={card.href}
                  className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition-all hover:border-indigo-200 hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-slate-500">
                      {card.label}
                    </p>
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ring-inset ${card.iconBg}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                  <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
                    {card.value}
                  </p>
                  <p className="mt-1.5 flex items-center justify-between text-xs text-slate-500">
                    <span>{card.sublabel}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-600" />
                  </p>
                </Link>
              );
            })}
      </div>

      {/* Recent Checked Papers & Recent Complaints */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Recent Checked Papers
              </h2>
              <p className="text-xs text-slate-500">
                Question-wise graded exams published by faculty
              </p>
            </div>
            <Link
              href="/student/papers"
              className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View All
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="p-5">
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-14 animate-pulse rounded-xl bg-slate-100"
                  />
                ))}
              </div>
            ) : recentEvaluations.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="No checked papers yet"
                description="Your evaluated exam papers and question-by-question marks will appear here once faculty publish them."
              />
            ) : (
              <div className="space-y-3">
                {recentEvaluations.map((ev) => {
                  const pct =
                    ev.totalMaxMarks > 0
                      ? Math.round(
                          (ev.totalObtainedMarks / ev.totalMaxMarks) * 100
                        )
                      : 0;
                  return (
                    <Link
                      key={ev._id}
                      href="/student/papers"
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 transition-colors hover:border-indigo-200 hover:bg-indigo-50/30"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <IdBadge value={ev.evaluationId} />
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {ev.examTitle}
                          </p>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {ev.facultyId?.fullName
                            ? `Checked by ${ev.facultyId.fullName}`
                            : ev.course}{" "}
                          • {ev.examDate}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-bold text-slate-900">
                          {ev.totalObtainedMarks} / {ev.totalMaxMarks}
                        </p>
                        <p className="text-xs font-semibold text-indigo-600">
                          {pct}%
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Recent Complaints
              </h2>
              <p className="text-xs text-slate-500">
                Status updates from college administration
              </p>
            </div>
            <Link
              href="/student/complaints"
              className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View All
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="p-5">
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-14 animate-pulse rounded-xl bg-slate-100"
                  />
                ))}
              </div>
            ) : recentComplaints.length === 0 ? (
              <EmptyState
                icon={MessageSquareWarning}
                title="No complaints filed"
                description="Raise an academic, exam, or infrastructure complaint anytime from Complaints."
              />
            ) : (
              <div className="space-y-3">
                {recentComplaints.map((comp) => (
                  <div
                    key={comp._id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <IdBadge value={comp.complaintId} />
                        <span className="text-xs font-medium text-slate-500">
                          {comp.category}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                        {comp.subject}
                      </p>
                    </div>
                    <ComplaintStatusBadge status={comp.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
