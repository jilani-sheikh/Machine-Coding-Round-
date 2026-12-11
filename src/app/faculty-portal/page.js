"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  FileCheck2,
  MessageSquareWarning,
  CalendarCheck,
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

export default function FacultyDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await fetch("/api/faculty-portal/dashboard", {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to load faculty dashboard.");
      }
      setData(json);
    } catch (err) {
      setError(err.message || "Unable to load faculty dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/faculty-portal/dashboard", { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || "Failed to load faculty dashboard.");
        }
        if (!cancelled) {
          setData(json);
          setError("");
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || "Unable to load faculty dashboard.");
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
    departmentStudentsCount: 0,
    departmentCoursesCount: 0,
    papersCheckedCount: 0,
    openComplaintsCount: 0,
  };
  const recentEvaluations = data?.recentEvaluations || [];
  const recentComplaints = data?.recentComplaints || [];

  const cards = [
    {
      label: "Department Active Students",
      value: kpis.departmentStudentsCount,
      sublabel: profile?.department
        ? `${profile.department} Department`
        : "Active enrollment",
      icon: Users,
      iconBg: "bg-indigo-50 text-indigo-600 ring-indigo-600/15",
      href: "/faculty-portal/attendance",
    },
    {
      label: "Papers Checked",
      value: kpis.papersCheckedCount,
      sublabel: "Evaluated exam scripts",
      icon: FileCheck2,
      iconBg: "bg-emerald-50 text-emerald-600 ring-emerald-600/15",
      href: "/faculty-portal/paper-checking",
    },
    {
      label: "Open Complaints",
      value: kpis.openComplaintsCount,
      sublabel: "Pending or On Hold",
      icon: MessageSquareWarning,
      iconBg: "bg-amber-50 text-amber-600 ring-amber-600/15",
      href: "/faculty-portal/complaints",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {profile ? `Welcome, ${profile.fullName}` : "Faculty Dashboard"}
            </h1>
            {profile?.facultyId ? <IdBadge value={profile.facultyId} /> : null}
            {profile?.department ? (
              <DepartmentBadge department={profile.department} />
            ) : null}
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {profile
              ? `${profile.designation} • ${profile.experience} years experience`
              : "Manage department attendance, question-wise paper evaluations, and complaints."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/faculty-portal/attendance"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <CalendarCheck className="h-4 w-4 text-indigo-600" />
            Mark Attendance
          </Link>
          <Link
            href="/faculty-portal/paper-checking"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700"
          >
            <FileCheck2 className="h-4 w-4" />
            Check Paper
          </Link>
          <button
            type="button"
            onClick={fetchDashboard}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
            title="Refresh"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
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

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {loading
          ? Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="h-4 w-32 animate-pulse rounded bg-slate-200" />
                <div className="mt-4 h-8 w-16 animate-pulse rounded bg-slate-200" />
                <div className="mt-2 h-3 w-28 animate-pulse rounded bg-slate-100" />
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

      {/* Quick Overview Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Checked Papers */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Recent Checked Papers
              </h2>
              <p className="text-xs text-slate-500">
                Latest question-wise evaluations you graded
              </p>
            </div>
            <Link
              href="/faculty-portal/paper-checking"
              className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Manage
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
                title="No papers checked yet"
                description="Start evaluating student exam scripts question by question."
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
                    <div
                      key={ev._id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <IdBadge value={ev.evaluationId} />
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {ev.studentId?.fullName || "Student"}
                          </p>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {ev.examTitle} • {ev.examDate}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-bold text-slate-900">
                          {ev.totalObtainedMarks} / {ev.totalMaxMarks}
                        </p>
                        <div className="mt-0.5 flex items-center justify-end gap-1.5">
                          <span className="text-xs font-medium text-slate-500">
                            {pct}%
                          </span>
                          <StatusBadge status={ev.status} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Recent Complaints */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                My Submitted Complaints
              </h2>
              <p className="text-xs text-slate-500">
                Track administrative status updates
              </p>
            </div>
            <Link
              href="/faculty-portal/complaints"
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
                title="No complaints submitted"
                description="Need IT, infrastructure, or academic support? Submit a complaint anytime."
              />
            ) : (
              <div className="space-y-3">
                {recentComplaints.map((comp) => (
                  <div
                    key={comp._id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3"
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
