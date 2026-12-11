"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addToast = useCallback(
    (type, message, duration = 4000) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev, { id, type, message }]);
      if (duration > 0) {
        setTimeout(() => {
          dismissToast(id);
        }, duration);
      }
    },
    [dismissToast]
  );

  const toast = useMemo(
    () => ({
      success: (msg, duration) => addToast("success", msg, duration),
      error: (msg, duration) => addToast("error", msg, duration),
      info: (msg, duration) => addToast("info", msg, duration),
    }),
    [addToast]
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 top-4 z-50 flex w-full max-w-sm flex-col gap-2.5 sm:right-6 sm:top-6"
      >
        {toasts.map((item) => {
          const styles = {
            success: {
              wrapper: "border-emerald-200 bg-white text-slate-900 shadow-lg",
              icon: "text-emerald-600",
              bar: "bg-emerald-500",
              IconComponent: CheckCircle2,
            },
            error: {
              wrapper: "border-rose-200 bg-white text-slate-900 shadow-lg",
              icon: "text-rose-600",
              bar: "bg-rose-500",
              IconComponent: AlertCircle,
            },
            info: {
              wrapper: "border-indigo-200 bg-white text-slate-900 shadow-lg",
              icon: "text-indigo-600",
              bar: "bg-indigo-500",
              IconComponent: Info,
            },
          }[item.type] || {
            wrapper: "border-slate-200 bg-white text-slate-900 shadow-lg",
            icon: "text-slate-600",
            bar: "bg-slate-500",
            IconComponent: Info,
          };

          const Icon = styles.IconComponent;

          return (
            <div
              key={item.id}
              className={`pointer-events-auto relative overflow-hidden rounded-xl border px-4 py-3.5 transition-all ${styles.wrapper}`}
            >
              <div
                className={`absolute bottom-0 left-0 top-0 w-1 ${styles.bar}`}
              />
              <div className="flex items-start gap-3 pl-1">
                <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${styles.icon}`} />
                <p className="flex-1 text-sm font-medium leading-5 text-slate-800">
                  {item.message}
                </p>
                <button
                  type="button"
                  onClick={() => dismissToast(item.id)}
                  className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                  aria-label="Close notification"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}
