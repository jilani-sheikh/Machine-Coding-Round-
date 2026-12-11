# CampusCore — College Management System

A responsive, production-ready College Management System built with **Next.js (App Router)**, **JavaScript/JSX**, **Tailwind CSS**, and **MongoDB (Mongoose)**.

## Modules

1. **Dashboard (`/`)** — Live KPI cards (Total Students, Total Faculty, Total Courses, Total Departments), department enrollment distribution bars, Active vs. Inactive breakdown, 5 most recent student registrations, and a one-click **Seed Demo Data** option when the database is empty.
2. **Students (`/students`)** — Full CRUD with auto-generated `STU-XXXX` IDs, department-filtered course selection, combined search (full name or email) and filters (department, status), inline/API validation, and delete confirmation.
3. **Faculty (`/faculty`)** — Full CRUD with auto-generated `FAC-XXXX` IDs, designation management, 10-digit phone and experience validation, plus name search and department filtering.
4. **Courses (`/courses`)** — Full CRUD with auto-generated `CRS-XXXX` IDs, uppercase unique `courseCode` enforcement, duration management, and formatted currency fees.
5. **Attendance (`/attendance`)** — Department, course, and date selectors loading all `Active` students for the chosen course, Present/Absent toggle controls, bulk Mark All Present/Absent actions, live summary counters, and upsert persistence (`POST /api/attendance`).

## Tech Stack

- **Framework:** Next.js 16 (App Router) & React 19
- **Styling:** Tailwind CSS v4 & Lucide React icons
- **Database:** MongoDB with Mongoose (cached global connection)

## Getting Started

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Configure environment variables:**

   Create a `.env.local` file in the project root (see `.env.example`) and set your MongoDB connection string:

   ```env
   MONGO_URI=mongodb://127.0.0.1:27017/college_management
   ```

3. **Run the development server:**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser. If the database is empty, click **Seed Demo Data** on the Dashboard (or send `POST /api/seed`) to populate sample departments (`CSE`, `IT`, `ECE`, `Mechanical`), courses, faculty, and students.

## Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Build the production bundle
- `npm run start` — Start the production server
- `npm run lint` — Run ESLint
