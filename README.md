# CampusCore — Multi-Role College Management System

A responsive, production-grade multi-role College Management System built with **Next.js (App Router)**, **JavaScript/JSX**, **Tailwind CSS**, and **MongoDB (Mongoose)** featuring **Admin**, **Faculty**, and **Student** portals secured with JWT (`jose`) and `bcryptjs`.

## Portals & Features

### 1. Authentication & Role-Based Authorization
- Edge-verified JWT (`auth_token` `httpOnly` cookie) via `src/middleware.js` and `src/lib/jwt.js`
- API-level authorization via `requireAuth(req, allowedRoles)` in `src/lib/auth.js`
- Automatic `User` account provisioning when Admin creates Students (`Student@123`) or Faculty (`Faculty@123`)
- Login page (`/login`) with One-Click Demo Login Pills

### 2. Admin Portal (`/`, `/students`, `/faculty`, `/courses`, `/attendance`, `/complaints`)
- **Dashboard (`/`)** — Live KPI cards, Students by Department distribution, Active vs. Inactive breakdown, 5 recent student registrations, and one-click Seed Demo Data.
- **Students (`/students`)** — Full CRUD (`STU-XXXX`), department-filtered courses, search/department/status filters, and auto-provisioned login notification.
- **Faculty (`/faculty`)** — Full CRUD (`FAC-XXXX`), designation management, department filter, and auto-provisioned login notification.
- **Courses (`/courses`)** — Full CRUD (`CRS-XXXX`), unique uppercase `courseCode`, duration, and currency fees.
- **Attendance (`/attendance`)** — Department/course/date attendance sheet with Present/Absent toggles and upsert persistence.
- **Complaints (`/complaints`)** — Filter complaints by role, status, and department; update status (`Pending`, `On Hold`, `Resolved`) and publish `resolutionRemark`.

### 3. Faculty Portal (`/faculty-portal/*`)
- **Dashboard (`/faculty-portal`)** — Active department student count, papers checked count, and open complaints count.
- **Attendance (`/faculty-portal/attendance`)** — Attendance management scoped to the faculty member's department.
- **Paper Checking (`/faculty-portal/paper-checking`)** — Dynamic question-by-question grading builder (`Q1`, `Q2`, ...) with live auto-calculated totals, percentage bar, per-question remarks, and overall feedback (`EVL-XXXX`).
- **Complaints (`/faculty-portal/complaints`)** — Submit complaints and view status updates and resolution remarks.

### 4. Student Portal (`/student/*`)
- **Dashboard (`/student`)** — Profile banner (`STU-XXXX`), Attendance %, Checked Papers count, Total & Pending/On-Hold Complaints KPIs.
- **My Attendance (`/student/attendance`)** — Cumulative attendance summary and date-wise session log scoped strictly to the logged-in student.
- **Checked Papers (`/student/papers`)** — View published checked papers (`EVL-XXXX`) and open detailed question-by-question marks and faculty remarks.
- **Complaints (`/student/complaints`)** — File new complaints and track resolution status (`Pending`, `On Hold`, `Resolved`).

## Getting Started

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Configure environment variables:**

   Create a `.env.local` file in the project root (see `.env.example`):

   ```env
   MONGO_URI=mongodb://127.0.0.1:27017/college_management
   JWT_SECRET=replace-with-a-long-random-secret-key
   ```

3. **Run the development server:**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000/login](http://localhost:3000/login). Click **Seed Demo Data** on `/login` (or call `POST /api/seed`) to initialize sample data and demo logins:
   - **Admin:** `admin@college.edu` / `Admin@123`
   - **Faculty:** `aarav.sharma@college.edu` / `Faculty@123`
   - **Student:** `rohan.verma@student.edu` / `Student@123`

## Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Build the production bundle (`next build --webpack`)
- `npm run start` — Start the production server
- `npm run lint` — Run ESLint
