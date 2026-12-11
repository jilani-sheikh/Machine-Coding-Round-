import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import {
  Attendance,
  Complaint,
  Course,
  Faculty,
  PaperEvaluation,
  Student,
  User,
} from "@/lib/models";
import { generateNextId, handleApiError } from "@/lib/apiHelpers";
import { DEFAULT_PASSWORDS, getTodayLocalDate } from "@/lib/constants";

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

function offsetLocalDate(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export async function POST() {
  try {
    await connectDB();

    let coursesCreated = 0;
    let facultyCreated = 0;
    let studentsCreated = 0;
    let usersCreated = 0;
    let complaintsCreated = 0;
    let evaluationsCreated = 0;

    const [adminHash, facultyHash, studentHash] = await Promise.all([
      bcrypt.hash(DEFAULT_PASSWORDS.admin, 10),
      bcrypt.hash(DEFAULT_PASSWORDS.faculty, 10),
      bcrypt.hash(DEFAULT_PASSWORDS.student, 10),
    ]);

    // 1. Ensure Admin User exists
    const adminExists = await User.exists({ email: "admin@college.edu" });
    if (!adminExists) {
      await User.create({
        name: "System Administrator",
        email: "admin@college.edu",
        passwordHash: adminHash,
        role: "admin",
        profileId: null,
      });
      usersCreated += 1;
    }

    // 2. Seed Courses
    for (const courseItem of SAMPLE_COURSES) {
      const exists = await Course.exists({ courseCode: courseItem.courseCode });
      if (!exists) {
        const courseId = await generateNextId(Course, "courseId", "CRS");
        await Course.create({ ...courseItem, courseId });
        coursesCreated += 1;
      }
    }

    // 3. Seed Faculty & linked User accounts
    for (const facultyItem of SAMPLE_FACULTY) {
      let member = await Faculty.findOne({ email: facultyItem.email });
      if (!member) {
        const facultyId = await generateNextId(Faculty, "facultyId", "FAC");
        member = await Faculty.create({ ...facultyItem, facultyId });
        facultyCreated += 1;
      }
      const userExists = await User.exists({ email: member.email });
      if (!userExists) {
        await User.create({
          name: member.fullName,
          email: member.email,
          passwordHash: facultyHash,
          role: "faculty",
          profileId: member._id,
        });
        usersCreated += 1;
      }
    }

    // 4. Seed Students & linked User accounts
    for (const studentItem of SAMPLE_STUDENTS) {
      let student = await Student.findOne({ email: studentItem.email });
      if (!student) {
        const studentId = await generateNextId(Student, "studentId", "STU");
        student = await Student.create({ ...studentItem, studentId });
        studentsCreated += 1;
      }
      const userExists = await User.exists({ email: student.email });
      if (!userExists) {
        await User.create({
          name: student.fullName,
          email: student.email,
          passwordHash: studentHash,
          role: "student",
          profileId: student._id,
        });
        usersCreated += 1;
      }
    }

    // 5. Seed Attendance for CSE B.Tech (today & recent sessions)
    const today = getTodayLocalDate();
    const cseStudents = await Student.find({
      department: "CSE",
      course: "B.Tech Computer Science & Engineering",
      status: "Active",
    })
      .select("_id email")
      .lean();

    if (cseStudents.length > 0) {
      const sampleDates = [today, offsetLocalDate(1), offsetLocalDate(2)];
      for (let i = 0; i < sampleDates.length; i += 1) {
        const targetDate = sampleDates[i];
        const existingAtt = await Attendance.exists({
          department: "CSE",
          course: "B.Tech Computer Science & Engineering",
          date: targetDate,
        });

        if (!existingAtt) {
          await Attendance.create({
            department: "CSE",
            course: "B.Tech Computer Science & Engineering",
            date: targetDate,
            records: cseStudents.map((s, sIdx) => ({
              studentId: s._id,
              status: i === 1 && sIdx === 1 ? "Absent" : "Present",
            })),
          });
        }
      }
    }

    // 6. Seed Sample Complaints (Pending, On Hold, Resolved for Student & Faculty)
    const [rohanUser, ishitaUser, aaravUser] = await Promise.all([
      User.findOne({ email: "rohan.verma@student.edu" }).lean(),
      User.findOne({ email: "ishita.chatterjee@student.edu" }).lean(),
      User.findOne({ email: "aarav.sharma@college.edu" }).lean(),
    ]);

    const sampleComplaints = [];
    if (rohanUser) {
      sampleComplaints.push(
        {
          raisedByUserId: rohanUser._id,
          raisedByRole: "student",
          raisedByName: rohanUser.name,
          department: "CSE",
          category: "Examination",
          subject: "Request for Mid-Sem Question 3 Re-totaling",
          description:
            "Kindly review the step marking for Question 3 in the Data Structures & Algorithms mid-semester evaluation.",
          status: "Pending",
          resolutionRemark: "",
        },
        {
          raisedByUserId: rohanUser._id,
          raisedByRole: "student",
          raisedByName: rohanUser.name,
          department: "CSE",
          category: "Attendance",
          subject: "Medical Leave Attendance Adjustment",
          description:
            "Submitted medical certificate at the department office for 2 days of absence last month.",
          status: "Resolved",
          resolutionRemark:
            "Verified medical certificate with CSE Coordinator; attendance record updated.",
        }
      );
    }

    if (ishitaUser) {
      sampleComplaints.push({
        raisedByUserId: ishitaUser._id,
        raisedByRole: "student",
        raisedByName: ishitaUser.name,
        department: "CSE",
        category: "Infrastructure",
        subject: "Lab Workstation 14 Compiler License",
        description:
          "Workstation 14 in CSE Lab-2 needs the updated C++ toolchain and IDE configuration.",
        status: "On Hold",
        resolutionRemark:
          "IT Lab Team scheduled maintenance for this Friday afternoon.",
      });
    }

    if (aaravUser) {
      sampleComplaints.push(
        {
          raisedByUserId: aaravUser._id,
          raisedByRole: "faculty",
          raisedByName: aaravUser.name,
          department: "CSE",
          category: "Infrastructure",
          subject: "Smart Projector Calibration in Room CS-302",
          description:
            "The HDMI display output in lecture hall CS-302 flickers intermittently during morning lectures.",
          status: "On Hold",
          resolutionRemark:
            "Replacement display cable ordered by Facility Operations.",
        },
        {
          raisedByUserId: aaravUser._id,
          raisedByRole: "faculty",
          raisedByName: aaravUser.name,
          department: "CSE",
          category: "Academics",
          subject: "Extra Tutorial Slot Request for B.Tech CSE",
          description:
            "Requesting one extra lab slot on Thursday afternoons for algorithm complexity workshops.",
          status: "Resolved",
          resolutionRemark:
            "Approved! CSE Lab-1 reserved Thursdays 3:00 PM - 4:30 PM.",
        }
      );
    }

    for (const comp of sampleComplaints) {
      const exists = await Complaint.exists({
        raisedByUserId: comp.raisedByUserId,
        subject: comp.subject,
      });
      if (!exists) {
        const complaintId = await generateNextId(Complaint, "complaintId", "CMP");
        await Complaint.create({ ...comp, complaintId });
        complaintsCreated += 1;
      }
    }

    // 7. Seed Sample Paper Evaluations with 4 graded questions
    const [rohanProfile, ishitaProfile, aaravProfile] = await Promise.all([
      Student.findOne({ email: "rohan.verma@student.edu" }).lean(),
      Student.findOne({ email: "ishita.chatterjee@student.edu" }).lean(),
      Faculty.findOne({ email: "aarav.sharma@college.edu" }).lean(),
    ]);

    if (aaravProfile && rohanProfile) {
      const evalExists1 = await PaperEvaluation.exists({
        studentId: rohanProfile._id,
        examTitle: "Mid-Semester Exam — Data Structures & Algorithms",
      });

      if (!evalExists1) {
        const questions = [
          {
            questionNumber: 1,
            questionText:
              "Explain time and space complexity of Merge Sort and compare it with Quick Sort.",
            studentAnswer:
              "Merge Sort guarantees O(n log n) time in all cases with O(n) auxiliary space, while Quick Sort averages O(n log n) in-place with O(n^2) worst case.",
            maxMarks: 10,
            marksObtained: 9,
            remarks: "Clear asymptotic comparison; mention stability explicitly.",
          },
          {
            questionNumber: 2,
            questionText:
              "Write the algorithm to detect a cycle in a singly linked list using O(1) space.",
            studentAnswer:
              "Use Floyd's Tortoise and Hare slow/fast pointers moving 1 and 2 steps. If they meet, a cycle exists.",
            maxMarks: 10,
            marksObtained: 10,
            remarks: "Spot-on pointer logic and edge-case handling.",
          },
          {
            questionNumber: 3,
            questionText:
              "Construct an AVL Tree by inserting 30, 20, 40, 10, 25, 35, 50 and explain rotations.",
            studentAnswer:
              "Inserted nodes in BST order and checked balance factors; tree remains balanced without rotations for this sequence.",
            maxMarks: 15,
            marksObtained: 12,
            remarks: "Diagram is neat; missed explicit balance factor annotations on leaf nodes.",
          },
          {
            questionNumber: 4,
            questionText:
              "Trace Dijkstra's shortest path algorithm on a weighted graph with non-negative edges.",
            studentAnswer:
              "Initialized source distance to 0, used a min-priority queue to greedily relax outgoing edges until all vertices finalized.",
            maxMarks: 15,
            marksObtained: 13,
            remarks: "Good step table; verify edge relaxation trace at step 3.",
          },
        ];

        const evaluationId = await generateNextId(
          PaperEvaluation,
          "evaluationId",
          "EVL"
        );
        await PaperEvaluation.create({
          evaluationId,
          studentId: rohanProfile._id,
          facultyId: aaravProfile._id,
          department: "CSE",
          course: "B.Tech Computer Science & Engineering",
          examTitle: "Mid-Semester Exam — Data Structures & Algorithms",
          examDate: offsetLocalDate(3),
          questions,
          totalMaxMarks: 50,
          totalObtainedMarks: 44,
          overallFeedback:
            "Strong conceptual clarity across trees and graph algorithms. Keep refining formal proof annotations.",
          status: "Checked",
        });
        evaluationsCreated += 1;
      }

      const evalExists2 = await PaperEvaluation.exists({
        studentId: rohanProfile._id,
        examTitle: "Unit Test 1 — Operating Systems",
      });

      if (!evalExists2) {
        const questions = [
          {
            questionNumber: 1,
            questionText:
              "Differentiate between process and thread context switching.",
            studentAnswer:
              "Process switching swaps memory maps and page tables, whereas threads share address space so switching saves only registers and stack pointer.",
            maxMarks: 10,
            marksObtained: 8.5,
            remarks: "Accurate comparison of PCB vs TCB overhead.",
          },
          {
            questionNumber: 2,
            questionText:
              "List the four Coffman conditions necessary for deadlock.",
            studentAnswer:
              "Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait.",
            maxMarks: 10,
            marksObtained: 10,
            remarks: "Complete and concise.",
          },
          {
            questionNumber: 3,
            questionText:
              "Compare Round Robin and Shortest Remaining Time First scheduling.",
            studentAnswer:
              "Round Robin ensures fairness using a time quantum while SRTF minimizes average waiting time but risks starvation.",
            maxMarks: 10,
            marksObtained: 8,
            remarks: "Could include a quick Gantt chart example.",
          },
        ];

        const evaluationId = await generateNextId(
          PaperEvaluation,
          "evaluationId",
          "EVL"
        );
        await PaperEvaluation.create({
          evaluationId,
          studentId: rohanProfile._id,
          facultyId: aaravProfile._id,
          department: "CSE",
          course: "B.Tech Computer Science & Engineering",
          examTitle: "Unit Test 1 — Operating Systems",
          examDate: offsetLocalDate(7),
          questions,
          totalMaxMarks: 30,
          totalObtainedMarks: 26.5,
          overallFeedback: "Very consistent performance across core OS concepts.",
          status: "Checked",
        });
        evaluationsCreated += 1;
      }
    }

    if (aaravProfile && ishitaProfile) {
      const evalExists3 = await PaperEvaluation.exists({
        studentId: ishitaProfile._id,
        examTitle: "Mid-Semester Exam — Data Structures & Algorithms",
      });

      if (!evalExists3) {
        const questions = [
          {
            questionNumber: 1,
            questionText:
              "Explain time and space complexity of Merge Sort and compare it with Quick Sort.",
            studentAnswer:
              "Merge Sort is stable and always O(n log n); Quick Sort is in-place on average with randomized pivot.",
            maxMarks: 10,
            marksObtained: 9.5,
            remarks: "Great discussion on randomized pivoting.",
          },
          {
            questionNumber: 2,
            questionText:
              "Write the algorithm to detect a cycle in a singly linked list using O(1) space.",
            studentAnswer:
              "Implemented slow and fast pointer traversal with null termination checks.",
            maxMarks: 10,
            marksObtained: 9,
            remarks: "Well structured.",
          },
          {
            questionNumber: 3,
            questionText:
              "Trace Dijkstra's shortest path algorithm on a weighted graph.",
            studentAnswer:
              "Maintained priority queue and distance array; updated shortest distances iteratively.",
            maxMarks: 15,
            marksObtained: 14,
            remarks: "Very clean trace.",
          },
        ];

        const evaluationId = await generateNextId(
          PaperEvaluation,
          "evaluationId",
          "EVL"
        );
        await PaperEvaluation.create({
          evaluationId,
          studentId: ishitaProfile._id,
          facultyId: aaravProfile._id,
          department: "CSE",
          course: "B.Tech Computer Science & Engineering",
          examTitle: "Mid-Semester Exam — Data Structures & Algorithms",
          examDate: offsetLocalDate(3),
          questions,
          totalMaxMarks: 35,
          totalObtainedMarks: 32.5,
          overallFeedback: "Excellent analytical rigor and neat presentation.",
          status: "Checked",
        });
        evaluationsCreated += 1;
      }
    }

    const totalAdded =
      coursesCreated +
      facultyCreated +
      studentsCreated +
      usersCreated +
      complaintsCreated +
      evaluationsCreated;

    return NextResponse.json(
      {
        seeded: totalAdded > 0,
        counts: {
          courses: coursesCreated,
          faculty: facultyCreated,
          students: studentsCreated,
          users: usersCreated,
          complaints: complaintsCreated,
          evaluations: evaluationsCreated,
        },
        demoAccounts: {
          admin: { email: "admin@college.edu", password: DEFAULT_PASSWORDS.admin },
          faculty: {
            email: "aarav.sharma@college.edu",
            password: DEFAULT_PASSWORDS.faculty,
          },
          student: {
            email: "rohan.verma@student.edu",
            password: DEFAULT_PASSWORDS.student,
          },
        },
        message:
          totalAdded > 0
            ? `Seeded ${coursesCreated} courses, ${facultyCreated} faculty, ${studentsCreated} students, ${usersCreated} user logins, ${complaintsCreated} complaints, and ${evaluationsCreated} evaluated papers.`
            : "Demo data and user accounts are already populated.",
      },
      { status: totalAdded > 0 ? 201 : 200 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
