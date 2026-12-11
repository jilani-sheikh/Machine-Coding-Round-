import "./globals.css";
import { ToastProvider } from "@/components/ToastProvider";
import AppShell from "@/components/AppShell";

export const metadata = {
  title: "CampusCore | College Management System",
  description:
    "Production-grade College Management System for managing students, faculty, courses, and attendance.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900">
        <ToastProvider>
          <AppShell>{children}</AppShell>
        </ToastProvider>
      </body>
    </html>
  );
}
