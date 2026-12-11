"use client";

import AttendanceWorkspace from "@/components/AttendanceWorkspace";
import { useAuth } from "@/components/AuthProvider";

export default function FacultyAttendancePage() {
  const { profile } = useAuth();
  const dept = profile?.department || null;

  return (
    <AttendanceWorkspace
      lockedDepartment={dept}
      title="Department Attendance"
      subtitle={
        dept
          ? `Mark and update daily attendance for Active students in the ${dept} department.`
          : "Mark and update daily attendance for your department courses."
      }
      emptyStudentsHref={null}
      showCoursesLink={false}
    />
  );
}
