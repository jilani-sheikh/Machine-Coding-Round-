import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { Student, Faculty, Course, Complaint } from "@/lib/models";
import { handleApiError } from "@/lib/apiHelpers";
import { requireAuth } from "@/lib/auth";

export async function GET(request) {
  try {
    const { errorResponse } = await requireAuth(request, ["admin"]);
    if (errorResponse) return errorResponse;

    await connectDB();

    const [
      totalStudents,
      activeStudents,
      inactiveStudents,
      totalFaculty,
      totalCourses,
      openComplaintsCount,
      studentDepts,
      facultyDepts,
      courseDepts,
      departmentAgg,
      recentStudents,
    ] = await Promise.all([
      Student.countDocuments(),
      Student.countDocuments({ status: "Active" }),
      Student.countDocuments({ status: "Inactive" }),
      Faculty.countDocuments(),
      Course.countDocuments(),
      Complaint.countDocuments({ status: { $in: ["Pending", "On Hold"] } }),
      Student.distinct("department"),
      Faculty.distinct("department"),
      Course.distinct("department"),
      Student.aggregate([
        {
          $group: {
            _id: "$department",
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1, _id: 1 } },
      ]),
      Student.find()
        .sort({ createdAt: -1, studentId: -1 })
        .limit(5)
        .select("studentId fullName department course admissionDate status createdAt")
        .lean(),
    ]);

    const departmentSet = new Set(
      [...studentDepts, ...facultyDepts, ...courseDepts]
        .map((d) => (typeof d === "string" ? d.trim() : ""))
        .filter(Boolean)
    );

    const deptCountMap = new Map();
    for (const item of departmentAgg) {
      if (item._id) {
        deptCountMap.set(item._id, item.count);
      }
    }

    const studentsByDepartment = Array.from(departmentSet)
      .map((dept) => {
        const count = deptCountMap.get(dept) || 0;
        const percentage =
          totalStudents > 0 ? Math.round((count / totalStudents) * 100) : 0;
        return {
          department: dept,
          count,
          percentage,
        };
      })
      .sort((a, b) => b.count - a.count || a.department.localeCompare(b.department));

    const activePercentage =
      totalStudents > 0 ? Math.round((activeStudents / totalStudents) * 100) : 0;
    const inactivePercentage =
      totalStudents > 0 ? 100 - activePercentage : 0;

    const isEmpty =
      totalStudents === 0 && totalFaculty === 0 && totalCourses === 0;

    return NextResponse.json({
      kpis: {
        totalStudents,
        totalFaculty,
        totalCourses,
        totalDepartments: departmentSet.size,
        openComplaintsCount,
      },
      studentStats: {
        total: totalStudents,
        active: activeStudents,
        inactive: inactiveStudents,
        activePercentage,
        inactivePercentage,
        byDepartment: studentsByDepartment,
      },
      recentStudents,
      isEmpty,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
