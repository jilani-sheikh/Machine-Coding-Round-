"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  GraduationCap,
  Users,
  BookOpen,
  CalendarCheck,
  MessageSquareWarning,
  FileCheck2,
  ClipboardCheck,
  Menu,
  X,
  Building2,
  LogOut,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { RoleBadge } from "@/components/Badge";

const NAV_BY_ROLE = {
  admin: [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/students", label: "Students", icon: GraduationCap },
    { href: "/faculty", label: "Faculty", icon: Users },
    { href: "/courses", label: "Courses", icon: BookOpen },
    { href: "/attendance", label: "Attendance", icon: CalendarCheck },
    { href: "/complaints", label: "Complaints", icon: MessageSquareWarning },
  ],
  faculty: [
    { href: "/faculty-portal", label: "Dashboard", icon: LayoutDashboard },
    {
      href: "/faculty-portal/attendance",
      label: "Attendance",
      icon: CalendarCheck,
    },
    {
      href: "/faculty-portal/paper-checking",
      label: "Paper Checking",
      icon: FileCheck2,
    },
    {
      href: "/faculty-portal/complaints",
      label: "Complaints",
      icon: MessageSquareWarning,
    },
  ],
  student: [
    { href: "/student", label: "Dashboard", icon: LayoutDashboard },
    {
      href: "/student/attendance",
      label: "My Attendance",
      icon: CalendarCheck,
    },
    {
      href: "/student/papers",
      label: "Checked Papers",
      icon: ClipboardCheck,
    },
    {
      href: "/student/complaints",
      label: "Complaints",
      icon: MessageSquareWarning,
    },
  ],
};

const PORTAL_TITLES = {
  admin: "Admin Portal",
  faculty: "Faculty Portal",
  student: "Student Portal",
};

const emptySubscribe = () => () => {};
const getTodayFormatted = () =>
  new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
const getEmptyString = () => "";

function isNavItemActive(pathname, href) {
  if (href === "/" || href === "/faculty-portal" || href === "/student") {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function getInitials(name) {
  if (!name) return "CC";
  const parts = String(name).trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function AppShell({ children }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const formattedToday = useSyncExternalStore(
    emptySubscribe,
    getTodayFormatted,
    getEmptyString
  );

  if (pathname === "/login") {
    return <>{children}</>;
  }

  const inferredRole =
    user?.role ||
    (pathname.startsWith("/faculty-portal")
      ? "faculty"
      : pathname.startsWith("/student")
      ? "student"
      : "admin");

  const navItems = NAV_BY_ROLE[inferredRole] || NAV_BY_ROLE.admin;
  const portalTitle = PORTAL_TITLES[inferredRole] || "College Portal";
  const activeNav =
    navItems.find((item) => isNavItemActive(pathname, item.href)) ||
    navItems[0];

  const renderSidebarLinks = (onNavigate) => (
    <nav className="flex-1 space-y-1.5 px-3 py-4">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = isNavItemActive(pathname, item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
              isActive
                ? "bg-indigo-600 text-white shadow-sm shadow-indigo-950/30"
                : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
            }`}
          >
            <Icon
              className={`h-4 w-4 shrink-0 transition-colors ${
                isActive
                  ? "text-white"
                  : "text-slate-400 group-hover:text-slate-200"
              }`}
            />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  const renderUserFooter = () => (
    <div className="space-y-3 border-t border-slate-800 p-4">
      <div className="rounded-xl bg-slate-800/70 px-3.5 py-3">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-xs font-semibold text-slate-100">
            {user?.name || "Authenticated User"}
          </p>
          <span className="rounded-md bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-300">
            {inferredRole}
          </span>
        </div>
        <p className="mt-1 truncate text-[11px] text-slate-400">
          {user?.email || formattedToday || "CampusCore"}
        </p>
      </div>

      <button
        type="button"
        onClick={logout}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700/80 bg-slate-800/40 px-3.5 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-200"
      >
        <LogOut className="h-3.5 w-3.5" />
        Logout
      </button>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:bg-slate-900 lg:text-slate-100">
        <div className="flex h-16 items-center gap-3 border-b border-slate-800 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <Building2 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-white">
              CampusCore
            </p>
            <p className="truncate text-[11px] font-medium text-slate-400">
              {portalTitle}
            </p>
          </div>
        </div>

        <div className="px-4 pt-5 pb-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Navigation
          </p>
        </div>

        {renderSidebarLinks()}
        {renderUserFooter()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[80vw] flex-col bg-slate-900 text-slate-100 shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">CampusCore</p>
                  <p className="text-[11px] text-slate-400">{portalTitle}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderSidebarLinks(() => setMobileMenuOpen(false))}
            {renderUserFooter()}
          </aside>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition-colors hover:bg-slate-50 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-400">
                {portalTitle}
              </span>
              <span className="text-slate-300">/</span>
              <span className="text-sm font-semibold text-slate-800">
                {activeNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {formattedToday ? (
              <span className="hidden rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600 md:inline-block">
                {formattedToday}
              </span>
            ) : null}

            <div className="flex items-center gap-2.5">
              <div className="hidden text-right sm:block">
                <p className="text-xs font-semibold text-slate-800">
                  {user?.name || "Loading..."}
                </p>
              </div>
              <RoleBadge role={inferredRole} />
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700 ring-1 ring-indigo-600/20">
                {getInitials(user?.name)}
              </div>
              <button
                type="button"
                onClick={logout}
                title="Logout"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
