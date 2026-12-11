import mongoose from "mongoose";

const StudentSchema = new mongoose.Schema(
  {
    studentId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    fullName: {
      type: String,
      required: [true, "Full name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please enter a valid email address"],
    },
    mobile: {
      type: String,
      required: [true, "Mobile number is required"],
      trim: true,
      match: [/^\d{10}$/, "Mobile number must be exactly 10 digits"],
    },
    gender: {
      type: String,
      required: [true, "Gender is required"],
      enum: {
        values: ["Male", "Female", "Other"],
        message: "Gender must be Male, Female, or Other",
      },
    },
    department: {
      type: String,
      required: [true, "Department is required"],
      trim: true,
    },
    course: {
      type: String,
      required: [true, "Course is required"],
      trim: true,
    },
    admissionDate: {
      type: String,
      required: [true, "Admission date is required"],
      match: [/^\d{4}-\d{2}-\d{2}$/, "Admission date must be YYYY-MM-DD"],
    },
    status: {
      type: String,
      enum: {
        values: ["Active", "Inactive"],
        message: "Status must be Active or Inactive",
      },
      default: "Active",
    },
  },
  { timestamps: true }
);

const FacultySchema = new mongoose.Schema(
  {
    facultyId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    fullName: {
      type: String,
      required: [true, "Full name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please enter a valid email address"],
    },
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true,
      match: [/^\d{10}$/, "Phone number must be exactly 10 digits"],
    },
    department: {
      type: String,
      required: [true, "Department is required"],
      trim: true,
    },
    designation: {
      type: String,
      required: [true, "Designation is required"],
      trim: true,
    },
    experience: {
      type: Number,
      required: [true, "Experience is required"],
      min: [0, "Experience cannot be negative"],
    },
  },
  { timestamps: true }
);

const CourseSchema = new mongoose.Schema(
  {
    courseId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    courseName: {
      type: String,
      required: [true, "Course name is required"],
      trim: true,
    },
    courseCode: {
      type: String,
      required: [true, "Course code is required"],
      unique: true,
      uppercase: true,
      trim: true,
    },
    department: {
      type: String,
      required: [true, "Department is required"],
      trim: true,
    },
    duration: {
      type: String,
      required: [true, "Duration is required"],
      trim: true,
    },
    courseFees: {
      type: Number,
      required: [true, "Course fees are required"],
      min: [0, "Course fees cannot be negative"],
    },
  },
  { timestamps: true }
);

const AttendanceRecordSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    status: {
      type: String,
      enum: ["Present", "Absent"],
      required: true,
    },
  },
  { _id: false }
);

const AttendanceSchema = new mongoose.Schema(
  {
    department: {
      type: String,
      required: [true, "Department is required"],
      trim: true,
    },
    course: {
      type: String,
      required: [true, "Course is required"],
      trim: true,
    },
    date: {
      type: String,
      required: [true, "Date is required"],
      match: [/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"],
    },
    records: {
      type: [AttendanceRecordSchema],
      default: [],
    },
  },
  { timestamps: true }
);

AttendanceSchema.index({ department: 1, course: 1, date: 1 }, { unique: true });

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please enter a valid email address"],
    },
    passwordHash: {
      type: String,
      required: [true, "Password hash is required"],
    },
    role: {
      type: String,
      required: [true, "Role is required"],
      enum: {
        values: ["admin", "faculty", "student"],
        message: "Role must be admin, faculty, or student",
      },
    },
    profileId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
  },
  { timestamps: true }
);

const ComplaintSchema = new mongoose.Schema(
  {
    complaintId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    raisedByUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    raisedByRole: {
      type: String,
      required: true,
      enum: ["student", "faculty"],
    },
    raisedByName: {
      type: String,
      required: [true, "Raiser name is required"],
      trim: true,
    },
    department: {
      type: String,
      required: [true, "Department is required"],
      trim: true,
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: {
        values: [
          "Academics",
          "Examination",
          "Attendance",
          "Infrastructure",
          "Other",
        ],
        message: "Invalid complaint category",
      },
    },
    subject: {
      type: String,
      required: [true, "Subject is required"],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
    },
    status: {
      type: String,
      enum: {
        values: ["Pending", "On Hold", "Resolved"],
        message: "Status must be Pending, On Hold, or Resolved",
      },
      default: "Pending",
    },
    resolutionRemark: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { timestamps: true }
);

const EvaluationQuestionSchema = new mongoose.Schema(
  {
    questionNumber: {
      type: Number,
      required: true,
      min: [1, "Question number must be at least 1"],
    },
    questionText: {
      type: String,
      required: [true, "Question text is required"],
      trim: true,
    },
    studentAnswer: {
      type: String,
      required: [true, "Student answer is required"],
      trim: true,
    },
    maxMarks: {
      type: Number,
      required: [true, "Max marks are required"],
      min: [1, "Max marks must be at least 1"],
    },
    marksObtained: {
      type: Number,
      required: [true, "Marks obtained are required"],
      min: [0, "Marks obtained cannot be negative"],
    },
    remarks: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { _id: false }
);

const PaperEvaluationSchema = new mongoose.Schema(
  {
    evaluationId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    facultyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Faculty",
      required: true,
    },
    department: {
      type: String,
      required: [true, "Department is required"],
      trim: true,
    },
    course: {
      type: String,
      required: [true, "Course is required"],
      trim: true,
    },
    examTitle: {
      type: String,
      required: [true, "Exam title is required"],
      trim: true,
    },
    examDate: {
      type: String,
      required: [true, "Exam date is required"],
      match: [/^\d{4}-\d{2}-\d{2}$/, "Exam date must be YYYY-MM-DD"],
    },
    questions: {
      type: [EvaluationQuestionSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "At least one evaluated question is required",
      },
    },
    totalMaxMarks: {
      type: Number,
      required: true,
      min: 1,
    },
    totalObtainedMarks: {
      type: Number,
      required: true,
      min: 0,
    },
    overallFeedback: {
      type: String,
      default: "",
      trim: true,
    },
    status: {
      type: String,
      enum: ["Draft", "Checked"],
      default: "Checked",
    },
  },
  { timestamps: true }
);

export const Student =
  mongoose.models.Student || mongoose.model("Student", StudentSchema);

export const Faculty =
  mongoose.models.Faculty || mongoose.model("Faculty", FacultySchema);

export const Course =
  mongoose.models.Course || mongoose.model("Course", CourseSchema);

export const Attendance =
  mongoose.models.Attendance || mongoose.model("Attendance", AttendanceSchema);

export const User =
  mongoose.models.User || mongoose.model("User", UserSchema);

export const Complaint =
  mongoose.models.Complaint || mongoose.model("Complaint", ComplaintSchema);

export const PaperEvaluation =
  mongoose.models.PaperEvaluation ||
  mongoose.model("PaperEvaluation", PaperEvaluationSchema);
