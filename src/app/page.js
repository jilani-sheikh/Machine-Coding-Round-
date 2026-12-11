"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  GraduationCap,
  Users,
  BookOpen,
  Building2,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Loader2,
  AlertCircle,
  UserCheck,
  UserX,
} from "lucide-react";
import { useToast } from "@/components/ToastProvider";
import { IdBadge, DepartmentBadge, StatusBadge } from "@/components/Badge";
import EmptyState from "@/components/EmptyState";

const BAR_COLORS = [
  "bg-indigo-600",
  "bg-sky-500",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-violet-500",
  "bg-rose-500",
];

export default function DashboardPage() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [seeding, setSeeding] = useState(false);

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to load dashboard statistics.");
      }
      setData(json);
    } catch (err) {
      setError(err.message || "Failed to connect to server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/dashboard", { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || "Failed to load dashboard statistics.");
        }
        if (!cancelled) {
          setData(json);
          setError("");
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || "Failed to connect to server.");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSeedDemoData = async () => {
    try {
      setSeeding(true);
      const res = await fetch("/api/seed", { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to seed demo data.");
      }
      toast.success(json.message || "Demo data seeded successfully.");
      await fetchDashboard();
    } catch (err) {
      toast.error(err.message || "Could not seed demo data.");
    } finally {
      setSeeding(false);
    }
  };

  const kpis = data?.kpis || {
    totalStudents: 0,
    totalFaculty: 0,
    totalCourses: 0,
    totalDepartments: 0,
  };

  const stats = data?.studentStats || {
    total: 0,
    active: 0,
    inactive: 0,
    activePercentage: 0,
    inactivePercentage: 0,
    byDepartment: [],
  };

  const recentStudents = data?.recentStudents || [];
  const isEmpty = Boolean(data?.isEmpty);

  const kpiCards = [
    {
      label: "Total Students",
      value: kpis.totalStudents,
      sublabel: `${stats.active} Active enrolled`,
      icon: GraduationCap,
      iconBg: "bg-indigo-50 text-indigo-600 ring-indigo-600/15",
      href: "/students",
    },
    {
      label: "Total Faculty",
      value: kpis.totalFaculty,
      sublabel: "Academic teaching staff",
      icon: Users,
      iconBg: "bg-sky-50 text-sky-600 ring-sky-600/15",
      href: "/faculty",
    },
    {
      label: "Total Courses",
      value: kpis.totalCourses,
      sublabel: "Active academic programs",
      icon: BookOpen,
      iconBg: "bg-violet-50 text-violet-600 ring-violet-600/15",
      href: "/courses",
    },
    {
      label: "Total Departments",
      value: kpis.totalDepartments,
      sublabel: "Derived dynamically",
      icon: Building2,
      iconBg: "bg-emerald-50 text-emerald-600 ring-emerald-600/15",
      href: "/courses",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Institution overview, enrollment distribution, and recent student registrations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!loading && isEmpty ? (
            <button
              type="button"
              onClick={handleSeedDemoData}
              disabled={seeding}
              className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-sm font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {seeding ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {seeding ? "Seeding Demo Data..." : "Seed Demo Data"}
            </button>
          ) : null}

          <button
            type="button"
            onClick={fetchDashboard}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Error State */}
      {error ? (
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <p className="text-sm font-semibold text-rose-900">
                Unable to load dashboard
              </p>
              <p className="text-sm text-rose-700">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={fetchDashboard}
            className="rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      ) : null}

      {/* Subtle Onboarding Banner when Database is Empty */}
      {!loading && !error && isEmpty ? (
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/90 via-white to-sky-50/80 p-5 shadow-xs sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Your College Database is Empty
              </h2>
              <p className="mt-0.5 text-sm text-slate-600">
                Populate sample departments (CSE, IT, ECE, Mechanical), courses, faculty, and students in one click to test the portal immediately.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSeedDemoData}
            disabled={seeding}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {seeding ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Seeding...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Seed Demo Data
              </>
            )}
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
                <div className="flex items-center justify-between">
                  <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />
                  <div className="h-10 w-10 animate-pulse rounded-xl bg-slate-100" />
                </div>
                <div className="mt-4 h-8 w-16 animate-pulse rounded bg-slate-200" />
                <div className="mt-2 h-3 w-32 animate-pulse rounded bg-slate-100" />
              </div>
            ))
          : kpiCards.map((card) => {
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

      {/* Student Statistics Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Students by Department */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Students by Department
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Enrollment distribution across academic departments
              </p>
            </div>
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
              {stats.total} Total
            </span>
          </div>

          <div className="mt-5 space-y-4">
            {loading ? (
              Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="space-y-2">
                  <div className="flex justify-between">
                    <div className="h-4 w-24 animate-pulse rounded bg-slate-200" />
                    <div className="h-4 w-12 animate-pulse rounded bg-slate-100" />
                  </div>
                  <div className="h-2.5 w-full animate-pulse rounded-full bg-slate-100" />
                </div>
              ))
            ) : stats.byDepartment.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500">
                No department enrollment data available yet.
              </div>
            ) : (
              stats.byDepartment.map((dept, idx) => {
                const barColor = BAR_COLORS[idx % BAR_COLORS.length];
                return (
                  <div key={dept.department} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-800">
                        {dept.department}
                      </span>
                      <span className="text-xs font-semibold text-slate-600">
                        {dept.count}{" "}
                        <span className="font-normal text-slate-400">
                          ({dept.percentage}%)
                        </span>
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                        style={{
                          width: `${
                            dept.count > 0 ? Math.max(dept.percentage, 4) : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Active vs. Inactive Students */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs lg:col-span-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Active vs. Inactive Students
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Current student enrollment status breakdown
            </p>
          </div>

          {loading ? (
            <div className="mt-6 space-y-4">
              <div className="h-4 w-full animate-pulse rounded-full bg-slate-100" />
              <div className="h-16 w-full animate-pulse rounded-xl bg-slate-100" />
              <div className="h-16 w-full animate-pulse rounded-xl bg-slate-100" />
            </div>
          ) : (
            <div className="mt-6 space-y-5">
              {/* Combined Segmented Bar */}
              <div>
                <div className="mb-2 flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>Active ({stats.activePercentage}%)</span>
                  <span>Inactive ({stats.inactivePercentage}%)</span>
                </div>
                <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100">
                  {stats.total > 0 ? (
                    <>
                      <div
                        className="h-full bg-emerald-500 transition-all duration-500"
                        style={{ width: `${stats.activePercentage}%` }}
                      />
                      <div
                        className="h-full bg-rose-500 transition-all duration-500"
                        style={{ width: `${stats.inactivePercentage}%` }}
                      />
                    </>
                  ) : null}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-xl border border-emerald-200/70 bg-emerald-50/60 px-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                      <UserCheck className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Active Students
                      </p>
                      <p className="text-xs text-slate-500">
                        Eligible for attendance & courses
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-emerald-700">
                      {stats.active}
                    </p>
                    <p className="text-xs font-medium text-emerald-600">
                      {stats.activePercentage}%
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-rose-200/70 bg-rose-50/60 px-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-100 text-rose-700">
                      <UserX className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Inactive Students
                      </p>
                      <p className="text-xs text-slate-500">
                        On leave, graduated, or archived
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-rose-700">
                      {stats.inactive}
                    </p>
                    <p className="text-xs font-medium text-rose-600">
                      {stats.inactivePercentage}%
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Recent Student Registrations */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Recent Student Registrations
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Showing the 5 most recently enrolled students
            </p>
          </div>
          <Link
            href="/students"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 transition-colors hover:text-indigo-700"
          >
            View All
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="divide-y divide-slate-100 px-6 py-2">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="flex items-center gap-4 py-3.5">
                <div className="h-4 w-20 animate-pulse rounded bg-slate-200" />
                <div className="h-4 flex-1 animate-pulse rounded bg-slate-100" />
                <div className="h-4 w-20 animate-pulse rounded bg-slate-100" />
                <div className="h-4 w-28 animate-pulse rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : recentStudents.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={GraduationCap}
              title="No students registered yet"
              description="Add your first student from the Students module or seed demo records to get started."
              action={
                <Link
                  href="/students"
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Go to Students
                </Link>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Student ID</th>
                  <th className="px-6 py-3.5">Full Name</th>
                  <th className="px-6 py-3.5">Department</th>
                  <th className="px-6 py-3.5">Course</th>
                  <th className="px-6 py-3.5">Admission Date</th>
                  <th className="px-6 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentStudents.map((student) => (
                  <tr
                    key={student._id}
                    className="transition-colors hover:bg-slate-50/80"
                  >
                    <td className="whitespace-nowrap px-6 py-3.5">
                      <IdBadge value={student.studentId} />
                    </td>
                    <td className="whitespace-nowrap px-6 py-3.5 font-medium text-slate-900">
                      {student.fullName}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3.5">
                      <DepartmentBadge department={student.department} />
                    </td>
                    <td className="max-w-xs truncate px-6 py-3.5 text-slate-600">
                      {student.course}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3.5 text-slate-600">
                      {student.admissionDate}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3.5">
                      <StatusBadge status={student.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
