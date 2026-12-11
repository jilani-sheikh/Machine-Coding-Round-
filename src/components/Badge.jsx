export function StatusBadge({ status }) {
  const isActive =
    status === "Active" || status === "Present" || status === "Checked";
  const isDraft = status === "Draft";

  if (isDraft) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-300">
        <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
        {status}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
        isActive
          ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20"
          : "bg-rose-50 text-rose-700 ring-rose-600/20"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          isActive ? "bg-emerald-500" : "bg-rose-500"
        }`}
      />
      {status}
    </span>
  );
}

export function ComplaintStatusBadge({ status }) {
  const styles = {
    Pending: "bg-amber-50 text-amber-800 ring-amber-600/20 dot:bg-amber-500",
    "On Hold": "bg-violet-50 text-violet-700 ring-violet-600/20",
    Resolved: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  };

  const dotColors = {
    Pending: "bg-amber-500",
    "On Hold": "bg-violet-500",
    Resolved: "bg-emerald-500",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
        styles[status] || "bg-slate-100 text-slate-700 ring-slate-200"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          dotColors[status] || "bg-slate-400"
        }`}
      />
      {status}
    </span>
  );
}

export function RoleBadge({ role }) {
  const normalized = String(role || "").toLowerCase();
  const styles = {
    admin: "bg-indigo-50 text-indigo-700 ring-indigo-600/20",
    faculty: "bg-sky-50 text-sky-700 ring-sky-600/20",
    student: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  };

  const label = normalized
    ? normalized.charAt(0).toUpperCase() + normalized.slice(1)
    : "User";

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
        styles[normalized] || "bg-slate-100 text-slate-700 ring-slate-200"
      }`}
    >
      {label}
    </span>
  );
}

export function IdBadge({ value }) {
  return (
    <span className="font-mono-id inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200">
      {value}
    </span>
  );
}

export function DepartmentBadge({ department }) {
  return (
    <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-600/15">
      {department}
    </span>
  );
}
