"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  CheckCircle2,
  XCircle,
  Save,
  Loader2,
  AlertCircle,
  Users,
  Check,
  X,
} from "lucide-react";
import EmptyState from "@/components/EmptyState";
import { TableSkeleton } from "@/components/TableSkeleton";
import { IdBadge } from "@/components/Badge";
import { useToast } from "@/components/ToastProvider";
import { STANDARD_DEPARTMENTS, getTodayLocalDate } from "@/lib/constants";

const emptySubscribe = () => () => {};
const getEmptyDate = () => "";

export default function AttendancePage() {
  const toast = useToast();

  const [courses, setCourses] = useState([]);
  const [metaLoading, setMetaLoading] = useState(true);

  // Control bar selections (date initialized safely via useSyncExternalStore to prevent hydration mismatch)
  const clientToday = useSyncExternalStore(
    emptySubscribe,
    getTodayLocalDate,
    getEmptyDate
  );
  const [department, setDepartment] = useState("");
  const [course, setCourse] = useState("");
  const [selectedDate, setSelectedDate] = useState(null);
  const date = selectedDate ?? clientToday;

  // Attendance records
  const [records, setRecords] = useState([]);
  const [alreadyRecorded, setAlreadyRecorded] = useState(false);
  const [loadingSheet, setLoadingSheet] = useState(false);
  const [sheetError, setSheetError] = useState("");
  const [saving, setSaving] = useState(false);

  // Load courses & initialize default department/course
  useEffect(() => {
    let active = true;
    async function loadCourses() {
      try {
        setMetaLoading(true);
        const res = await fetch("/api/courses", { cache: "no-store" });
        const json = await res.json();
        if (!active) return;

        const fetchedCourses = res.ok ? json.courses || [] : [];
        setCourses(fetchedCourses);

        if (fetchedCourses.length > 0) {
          const initialDept = fetchedCourses[0].department;
          const initialCourse = fetchedCourses[0].courseName;
          setDepartment(initialDept);
          setCourse(initialCourse);
        } else {
          setDepartment(STANDARD_DEPARTMENTS[0]);
          setCourse("");
        }
      } catch {
        if (active) {
          setDepartment(STANDARD_DEPARTMENTS[0]);
        }
      } finally {
        if (active) setMetaLoading(false);
      }
    }
    loadCourses();
    return () => {
      active = false;
    };
  }, []);

  const departmentOptions = useMemo(() => {
    const set = new Set();
    courses.forEach((c) => c.department && set.add(c.department));
    if (set.size === 0) {
      STANDARD_DEPARTMENTS.forEach((d) => set.add(d));
    }
    return Array.from(set);
  }, [courses]);

  const filteredCourseOptions = useMemo(() => {
    if (!department) return courses;
    const matched = courses.filter((c) => c.department === department);
    return matched.length > 0 ? matched : courses;
  }, [courses, department]);

  const handleDepartmentChange = (nextDept) => {
    setDepartment(nextDept);
    const matched = courses.filter((c) => c.department === nextDept);
    const pool = matched.length > 0 ? matched : courses;
    setCourse(pool[0]?.courseName || "");
  };

  const fetchAttendanceSheet = useCallback(async () => {
    if (!department || !course || !date) {
      setRecords([]);
      setAlreadyRecorded(false);
      return;
    }

    try {
      setLoadingSheet(true);
      setSheetError("");
      const params = new URLSearchParams({
        department,
        course,
        date,
      });

      const res = await fetch(`/api/attendance?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || "Failed to load attendance sheet.");
      }

      setRecords(json.students || []);
      setAlreadyRecorded(Boolean(json.alreadyRecorded));
    } catch (err) {
      setSheetError(err.message || "Unable to fetch attendance records.");
      setRecords([]);
    } finally {
      setLoadingSheet(false);
    }
  }, [department, course, date]);

  useEffect(() => {
    if (!metaLoading && department && course && date) {
      const timer = setTimeout(() => {
        fetchAttendanceSheet();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [metaLoading, department, course, date, fetchAttendanceSheet]);

  const setStudentStatus = (studentObjectId, nextStatus) => {
    setRecords((prev) =>
      prev.map((row) =>
        row._id === studentObjectId ? { ...row, status: nextStatus } : row
      )
    );
  };

  const markAll = (status) => {
    setRecords((prev) => prev.map((row) => ({ ...row, status })));
  };

  const summary = useMemo(() => {
    let present = 0;
    let absent = 0;
    for (const row of records) {
      if (row.status === "Present") present += 1;
      else absent += 1;
    }
    return { present, absent, total: records.length };
  }, [records]);

  const handleSaveAttendance = async () => {
    if (!department || !course || !date || records.length === 0) return;

    try {
      setSaving(true);
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          department,
          course,
          date,
          records: records.map((r) => ({
            studentId: r._id,
            status: r.status,
          })),
        }),
      });
      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || "Failed to save attendance.");
      }

      setAlreadyRecorded(true);
      toast.success(
        json.message ||
          `Attendance saved for ${course} on ${date} (${summary.present} Present, ${summary.absent} Absent).`
      );
    } catch (err) {
      toast.error(err.message || "Could not save attendance.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Attendance Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Mark and update daily attendance for active students by department and course.
          </p>
        </div>

        {department && course && date && !loadingSheet && records.length > 0 ? (
          <span
            className={`inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${
              alreadyRecorded
                ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20"
                : "bg-indigo-50 text-indigo-700 ring-indigo-600/20"
            }`}
          >
            <CalendarCheck className="h-3.5 w-3.5" />
            {alreadyRecorded
              ? "Saved Attendance Loaded"
              : "New Attendance Sheet"}
          </span>
        ) : null}
      </div>

      {/* Control Bar */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-4">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Department
            </label>
            <select
              value={department}
              onChange={(e) => handleDepartmentChange(e.target.value)}
              disabled={metaLoading}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              {departmentOptions.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-5">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Course
            </label>
            <select
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              disabled={metaLoading || filteredCourseOptions.length === 0}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60"
            >
              {filteredCourseOptions.length === 0 ? (
                <option value="">No courses available</option>
              ) : (
                filteredCourseOptions.map((c) => (
                  <option key={c._id} value={c.courseName}>
                    {c.courseName} ({c.courseCode})
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>
      </div>

      {/* Sheet Error */}
      {sheetError ? (
        <div className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4">
          <div className="flex items-center gap-3 text-sm text-rose-800">
            <AlertCircle className="h-5 w-5 text-rose-600" />
            <span>{sheetError}</span>
          </div>
          <button
            type="button"
            onClick={fetchAttendanceSheet}
            className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      ) : null}

      {/* Summary & Bulk Controls */}
      {!metaLoading && !loadingSheet && records.length > 0 ? (
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/90 bg-white px-5 py-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
              <CheckCircle2 className="h-4 w-4" />
              Present: {summary.present}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-1.5 text-sm font-semibold text-rose-700 ring-1 ring-rose-600/20">
              <XCircle className="h-4 w-4" />
              Absent: {summary.absent}
            </span>
            <span className="text-xs font-medium text-slate-500">
              Total Active: {summary.total}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => markAll("Present")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
            >
              <Check className="h-3.5 w-3.5" />
              Mark All Present
            </button>
            <button
              type="button"
              onClick={() => markAll("Absent")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100"
            >
              <X className="h-3.5 w-3.5" />
              Mark All Absent
            </button>
            <button
              type="button"
              onClick={handleSaveAttendance}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save Attendance
                </>
              )}
            </button>
          </div>
        </div>
      ) : null}

      {/* Attendance Table */}
      {metaLoading || loadingSheet ? (
        <TableSkeleton rows={5} columns={5} />
      ) : !course ? (
        <EmptyState
          icon={CalendarCheck}
          title="No courses available"
          description="Create at least one course and enroll active students before taking attendance."
          action={
            <Link
              href="/courses"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Manage Courses
            </Link>
          }
        />
      ) : records.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No active students in this course"
          description={`There are currently no Active students enrolled under ${department} — ${course}.`}
          action={
            <Link
              href="/students"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Manage Students
            </Link>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="w-14 px-5 py-3.5">#</th>
                  <th className="whitespace-nowrap px-5 py-3.5">Student ID</th>
                  <th className="whitespace-nowrap px-5 py-3.5">Full Name</th>
                  <th className="whitespace-nowrap px-5 py-3.5">Email</th>
                  <th className="whitespace-nowrap px-5 py-3.5 text-right">
                    Attendance Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((student, index) => {
                  const isPresent = student.status === "Present";
                  return (
                    <tr
                      key={student._id}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="px-5 py-3.5 text-xs font-medium text-slate-400">
                        {index + 1}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <IdBadge value={student.studentId} />
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 font-medium text-slate-900">
                        {student.fullName}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                        {student.email}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div
                          className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1"
                          role="radiogroup"
                          aria-label={`Attendance for ${student.fullName}`}
                        >
                          <button
                            type="button"
                            role="radio"
                            aria-checked={isPresent}
                            onClick={() =>
                              setStudentStatus(student._id, "Present")
                            }
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                              isPresent
                                ? "bg-emerald-600 text-white shadow-xs"
                                : "text-slate-600 hover:bg-white hover:text-emerald-700"
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" />
                            Present
                          </button>
                          <button
                            type="button"
                            role="radio"
                            aria-checked={!isPresent}
                            onClick={() =>
                              setStudentStatus(student._id, "Absent")
                            }
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                              !isPresent
                                ? "bg-rose-600 text-white shadow-xs"
                                : "text-slate-600 hover:bg-white hover:text-rose-700"
                            }`}
                          >
                            <X className="h-3.5 w-3.5" />
                            Absent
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
    </div>
  );
}
