export const STANDARD_DEPARTMENTS = [
  "CSE",
  "IT",
  "ECE",
  "Mechanical",
  "Civil",
  "EEE",
];

export const GENDER_OPTIONS = ["Male", "Female", "Other"];

export const STUDENT_STATUS_OPTIONS = ["Active", "Inactive"];

export const DESIGNATION_OPTIONS = [
  "Professor",
  "Associate Professor",
  "Assistant Professor",
  "Lecturer",
];

export const DURATION_SUGGESTIONS = [
  "4 Years",
  "3 Years",
  "2 Years",
  "1 Year",
  "6 Months",
];

export const COMPLAINT_CATEGORIES = [
  "Academics",
  "Examination",
  "Attendance",
  "Infrastructure",
  "Other",
];

export const COMPLAINT_STATUSES = ["Pending", "On Hold", "Resolved"];

export const DEFAULT_PASSWORDS = {
  admin: "Admin@123",
  faculty: "Faculty@123",
  student: "Student@123",
};

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const TEN_DIGIT_REGEX = /^\d{10}$/;

/**
 * Formats a numeric fee amount into localized currency string.
 */
export function formatCurrency(amount) {
  const num = Number(amount);
  if (Number.isNaN(num)) return "₹0";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(num);
}

/**
 * Returns today's date in local YYYY-MM-DD format.
 */
export function getTodayLocalDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
