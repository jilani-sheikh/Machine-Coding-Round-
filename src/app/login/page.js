"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  Sparkles,
  ShieldCheck,
  Users,
  GraduationCap,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { useToast } from "@/components/ToastProvider";
import { DEFAULT_PASSWORDS, EMAIL_REGEX } from "@/lib/constants";

const DEMO_ACCOUNTS = [
  {
    label: "Admin Demo",
    role: "admin",
    email: "admin@college.edu",
    password: DEFAULT_PASSWORDS.admin,
    icon: ShieldCheck,
    badgeClass:
      "border-indigo-200 bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100",
  },
  {
    label: "Faculty Demo",
    role: "faculty",
    email: "aarav.sharma@college.edu",
    password: DEFAULT_PASSWORDS.faculty,
    icon: Users,
    badgeClass: "border-sky-200 bg-sky-50/70 text-sky-700 hover:bg-sky-100",
  },
  {
    label: "Student Demo",
    role: "student",
    email: "rohan.verma@student.edu",
    password: DEFAULT_PASSWORDS.student,
    icon: GraduationCap,
    badgeClass:
      "border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { refreshAuth } = useAuth();
  const toast = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const performLogin = async (loginEmail, loginPassword) => {
    setApiError("");
    try {
      setSubmitting(true);
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail.trim().toLowerCase(),
          password: loginPassword,
        }),
      });
      const json = await res.json();

      if (!res.ok) {
        setApiError(json.error || "Invalid email or password.");
        return;
      }

      await refreshAuth();
      toast.success(`Welcome back, ${json.user?.name || "User"}!`);
      router.replace(json.redirectPath || "/");
      router.refresh();
    } catch (err) {
      setApiError(err.message || "Network error while signing in.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = {};
    if (!email.trim()) {
      errors.email = "Email is required.";
    } else if (!EMAIL_REGEX.test(email.trim())) {
      errors.email = "Enter a valid email address.";
    }
    if (!password) {
      errors.password = "Password is required.";
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    await performLogin(email, password);
  };

  const handleDemoLogin = async (account) => {
    setEmail(account.email);
    setPassword(account.password);
    setFieldErrors({});
    await performLogin(account.email, account.password);
  };

  const handleSeedDemo = async () => {
    try {
      setSeeding(true);
      setApiError("");
      const res = await fetch("/api/seed", { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to seed demo data.");
      }
      toast.success(json.message || "Demo data and accounts seeded.");
    } catch (err) {
      setApiError(err.message || "Could not seed demo accounts.");
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-100 via-slate-50 to-indigo-50/70 px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md shadow-indigo-500/25">
            <Building2 className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
            CampusCore Portal
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Sign in to access Admin, Faculty, or Student dashboards
          </p>
        </div>

        {/* Login Card */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {apiError ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{apiError}</span>
              </div>
            ) : null}

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setFieldErrors((p) => ({ ...p, email: "" }));
                  }}
                  placeholder="you@college.edu"
                  className={`w-full rounded-xl border py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 ${
                    fieldErrors.email
                      ? "border-rose-300 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/20"
                      : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                  }`}
                />
              </div>
              {fieldErrors.email ? (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.email}</p>
              ) : null}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setFieldErrors((p) => ({ ...p, password: "" }));
                  }}
                  placeholder="Enter your password"
                  className={`w-full rounded-xl border py-2.5 pl-10 pr-11 text-sm focus:outline-none focus:ring-2 ${
                    fieldErrors.password
                      ? "border-rose-300 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/20"
                      : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {fieldErrors.password ? (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.password}
                </p>
              ) : null}
            </div>

            <button
              type="submit"
              disabled={submitting || seeding}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                "Sign In"
              )}
            </button>
          </form>

          {/* One-Click Demo Login Pills */}
          <div className="mt-6 border-t border-slate-100 pt-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                One-Click Demo Logins
              </p>
              <button
                type="button"
                onClick={handleSeedDemo}
                disabled={seeding || submitting}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 disabled:opacity-50"
              >
                {seeding ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Sparkles className="h-3 w-3" />
                )}
                Seed Demo Data
              </button>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {DEMO_ACCOUNTS.map((acc) => {
                const Icon = acc.icon;
                return (
                  <button
                    key={acc.role}
                    type="button"
                    disabled={submitting || seeding}
                    onClick={() => handleDemoLogin(acc)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-60 ${acc.badgeClass}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {acc.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-3.5 space-y-1 rounded-xl bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-500">
              <p>
                <span className="font-semibold text-slate-700">Admin:</span>{" "}
                admin@college.edu / {DEFAULT_PASSWORDS.admin}
              </p>
              <p>
                <span className="font-semibold text-slate-700">Faculty:</span>{" "}
                aarav.sharma@college.edu / {DEFAULT_PASSWORDS.faculty}
              </p>
              <p>
                <span className="font-semibold text-slate-700">Student:</span>{" "}
                rohan.verma@student.edu / {DEFAULT_PASSWORDS.student}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
