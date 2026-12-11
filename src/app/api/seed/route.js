import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { Student, Faculty, Course, Attendance } from "@/lib/models";
import { generateNextId, handleApiError } from "@/lib/apiHelpers";
import { getTodayLocalDate } from "@/lib/constants";

const SAMPLE_COURSES = [
  {
    courseName: "B.Tech Computer Science & Engineering",
    courseCode: "CSE101",
    department: "CSE",
    duration: "4 Years",
    courseFees: 125000,
  },
  {
    courseName: "M.Tech Artificial Intelligence & ML",
    courseCode: "CSE201",
    department: "CSE",
    duration: "2 Years",
    courseFees: 145000,
  },
  {
    courseName: "B.Tech Information Technology",
    courseCode: "IT101",
    department: "IT",
    duration: "4 Years",
    courseFees: 115000,
  },
  {
    courseName: "B.Sc Cloud & Cybersecurity",
    courseCode: "IT205",
    department: "IT",
    duration: "3 Years",
    courseFees: 95000,
  },
  {
    courseName: "B.Tech Electronics & Communication",
    courseCode: "ECE101",
    department: "ECE",
    duration: "4 Years",
    courseFees: 110000,
  },
  {
    courseName: "M.Tech VLSI & Embedded Systems",
    courseCode: "ECE202",
    department: "ECE",
    duration: "2 Years",
    courseFees: 135000,
  },
  {
    courseName: "B.Tech Mechanical Engineering",
    courseCode: "MEC101",
    department: "Mechanical",
    duration: "4 Years",
    courseFees: 105000,
  },
  {
    courseName: "Diploma in Robotics & Automation",
    courseCode: "MEC301",
    department: "Mechanical",
    duration: "1 Year",
    courseFees: 75000,
  },
];

const SAMPLE_FACULTY = [
  {
    fullName: "Dr. Aarav Sharma",
    email: "aarav.sharma@college.edu",
    phone: "9876543210",
    department: "CSE",
    designation: "Professor",
    experience: 14,
  },
  {
    fullName: "Prof. Meera Nair",
    email: "meera.nair@college.edu",
    phone: "9876543211",
    department: "CSE",
    designation: "Associate Professor",
    experience: 9,
  },
  {
    fullName: "Dr. Vikram Patel",
    email: "vikram.patel@college.edu",
    phone: "9876543212",
    department: "IT",
    designation: "Professor",
    experience: 12,
  },
  {
    fullName: "Ananya Deshmukh",
    email: "ananya.deshmukh@college.edu",
    phone: "9876543213",
    department: "IT",
    designation: "Assistant Professor",
    experience: 5,
  },
  {
    fullName: "Dr. Rajesh Iyer",
    email: "rajesh.iyer@college.edu",
    phone: "9876543214",
    department: "ECE",
    designation: "Professor",
    experience: 16,
  },
  {
    fullName: "Karthik Subramanian",
    email: "karthik.subramanian@college.edu",
    phone: "9876543215",
    department: "ECE",
    designation: "Lecturer",
    experience: 3,
  },
  {
    fullName: "Dr. Suresh Kulkarni",
    email: "suresh.kulkarni@college.edu",
    phone: "9876543216",
    department: "Mechanical",
    designation: "Associate Professor",
    experience: 11,
  },
  {
    fullName: "Priya Menon",
    email: "priya.menon@college.edu",
    phone: "9876543217",
    department: "Mechanical",
    designation: "Assistant Professor",
    experience: 6,
  },
];

const SAMPLE_STUDENTS = [
  {
    fullName: "Rohan Verma",
    email: "rohan.verma@student.edu",
    mobile: "9123456701",
    gender: "Male",
    department: "CSE",
    course: "B.Tech Computer Science & Engineering",
    admissionDate: "2024-08-01",
    status: "Active",
  },
  {
    fullName: "Ishita Chatterjee",
    email: "ishita.chatterjee@student.edu",
    mobile: "9123456702",
    gender: "Female",
    department: "CSE",
    course: "B.Tech Computer Science & Engineering",
    admissionDate: "2024-08-03",
    status: "Active",
  },
  {
    fullName: "Aditya Malhotra",
    email: "aditya.malhotra@student.edu",
    mobile: "9123456703",
    gender: "Male",
    department: "CSE",
    course: "M.Tech Artificial Intelligence & ML",
    admissionDate: "2025-01-15",
    status: "Active",
  },
  {
    fullName: "Sneha Reddy",
    email: "sneha.reddy@student.edu",
    mobile: "9123456704",
    gender: "Female",
    department: "IT",
    course: "B.Tech Information Technology",
    admissionDate: "2024-08-05",
    status: "Active",
  },
  {
    fullName: "Devansh Joshi",
    email: "devansh.joshi@student.edu",
    mobile: "9123456705",
    gender: "Male",
    department: "IT",
    course: "B.Tech Information Technology",
    admissionDate: "2024-08-09",
    status: "Inactive",
  },
  {
    fullName: "Neha Kapoor",
    email: "neha.kapoor@student.edu",
    mobile: "9123456706",
    gender: "Female",
    department: "IT",
    course: "B.Sc Cloud & Cybersecurity",
    admissionDate: "2025-07-20",
    status: "Active",
  },
  {
    fullName: "Siddharth Rao",
    email: "siddharth.rao@student.edu",
    mobile: "9123456707",
    gender: "Male",
    department: "ECE",
    course: "B.Tech Electronics & Communication",
    admissionDate: "2024-08-12",
    status: "Active",
  },
  {
    fullName: "Kavya Krishnan",
    email: "kavya.krishnan@student.edu",
    mobile: "9123456708",
    gender: "Female",
    department: "ECE",
    course: "B.Tech Electronics & Communication",
    admissionDate: "2025-07-25",
    status: "Active",
  },
  {
    fullName: "Arjun Bansal",
    email: "arjun.bansal@student.edu",
    mobile: "9123456709",
    gender: "Male",
    department: "ECE",
    course: "M.Tech VLSI & Embedded Systems",
    admissionDate: "2025-08-02",
    status: "Inactive",
  },
  {
    fullName: "Tanvi Deshpande",
    email: "tanvi.deshpande@student.edu",
    mobile: "9123456710",
    gender: "Female",
    department: "Mechanical",
    course: "B.Tech Mechanical Engineering",
    admissionDate: "2025-08-04",
    status: "Active",
  },
  {
    fullName: "Harshvardhan Singh",
    email: "harsh.singh@student.edu",
    mobile: "9123456711",
    gender: "Male",
    department: "Mechanical",
    course: "B.Tech Mechanical Engineering",
    admissionDate: "2026-01-12",
    status: "Active",
  },
  {
    fullName: "Samira Khan",
    email: "samira.khan@student.edu",
    mobile: "9123456712",
    gender: "Other",
    department: "Mechanical",
    course: "Diploma in Robotics & Automation",
    admissionDate: "2026-07-18",
    status: "Active",
  },
];

export async function POST() {
  try {
    await connectDB();

    let coursesCreated = 0;
    let facultyCreated = 0;
    let studentsCreated = 0;

    for (const courseItem of SAMPLE_COURSES) {
      const exists = await Course.exists({ courseCode: courseItem.courseCode });
      if (!exists) {
        const courseId = await generateNextId(Course, "courseId", "CRS");
        await Course.create({ ...courseItem, courseId });
        coursesCreated += 1;
      }
    }

    for (const facultyItem of SAMPLE_FACULTY) {
      const exists = await Faculty.exists({ email: facultyItem.email });
      if (!exists) {
        const facultyId = await generateNextId(Faculty, "facultyId", "FAC");
        await Faculty.create({ ...facultyItem, facultyId });
        facultyCreated += 1;
      }
    }

    for (const studentItem of SAMPLE_STUDENTS) {
      const exists = await Student.exists({ email: studentItem.email });
      if (!exists) {
        const studentId = await generateNextId(Student, "studentId", "STU");
        await Student.create({ ...studentItem, studentId });
        studentsCreated += 1;
      }
    }

    // Seed initial attendance record for CSE B.Tech if none exists for today
    const today = getTodayLocalDate();
    const cseStudents = await Student.find({
      department: "CSE",
      course: "B.Tech Computer Science & Engineering",
      status: "Active",
    })
      .select("_id")
      .lean();

    if (cseStudents.length > 0) {
      const existingAtt = await Attendance.exists({
        department: "CSE",
        course: "B.Tech Computer Science & Engineering",
        date: today,
      });

      if (!existingAtt) {
        await Attendance.create({
          department: "CSE",
          course: "B.Tech Computer Science & Engineering",
          date: today,
          records: cseStudents.map((s) => ({
            studentId: s._id,
            status: "Present",
          })),
        });
      }
    }

    const totalAdded = coursesCreated + facultyCreated + studentsCreated;

    return NextResponse.json(
      {
        seeded: totalAdded > 0,
        counts: {
          courses: coursesCreated,
          faculty: facultyCreated,
          students: studentsCreated,
        },
        message:
          totalAdded > 0
            ? `Seeded ${coursesCreated} courses, ${facultyCreated} faculty, and ${studentsCreated} students.`
            : "Demo data is already populated.",
      },
      { status: totalAdded > 0 ? 201 : 200 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
