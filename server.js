// server.js
const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const fs = require("fs");
const multer = require("multer");

const app = express();
const PORT = 3000;

// ---------------- Ensure uploads directory exists ----------------
const UPLOAD_DIR = path.join(__dirname, "uploads");
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// ---------------- Middleware ----------------
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files
app.use(express.static(path.join(__dirname, "public")));
app.use("/uploads", express.static(UPLOAD_DIR));

// ---------------- MongoDB Connection ----------------
mongoose
  .connect("mongodb://127.0.0.1:27017/studentdb")
  .then(() => console.log("✅ Connected to MongoDB"))
  .catch((err) => console.error("❌ MongoDB connection error:", err));

// ---------------- Student Schema ----------------
const studentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    age: Number,
    gender: String,
    course: String,
    year: String,
    rollNumber: { type: String, unique: true, required: true },
    profilePic: String, // "/uploads/12345.png"
  },
  { timestamps: true }
);

const Student = mongoose.model("Student", studentSchema);

// ---------------- Multer Setup ----------------
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) =>
    cb(null, Date.now() + path.extname(file.originalname)),
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

// ---------------- Helper ----------------
function addFullUrl(req, studentObj) {
  if (!studentObj) return studentObj;
  if (studentObj.profilePic && !studentObj.profilePic.startsWith("http")) {
    const host = `${req.protocol}://${req.get("host")}`;
    studentObj.profilePic = host + studentObj.profilePic;
  }
  return studentObj;
}

// ---------------- Routes ----------------

// Get all students
app.get("/api/students", async (req, res) => {
  try {
    const students = await Student.find().lean();
    const host = `${req.protocol}://${req.get("host")}`;
    const mapped = students.map((s) => {
      if (s.profilePic && !s.profilePic.startsWith("http"))
        s.profilePic = host + s.profilePic;
      return s;
    });
    res.json(mapped);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error while fetching students" });
  }
});

// Add new student
app.post("/api/students", upload.single("profilePic"), async (req, res) => {
  try {
    const { name, age, gender, course, year, rollNumber } = req.body;

    const studentData = {
      name,
      age: age ? parseInt(age) : undefined,
      gender,
      course,
      year,
      rollNumber,
    };

    if (req.file) {
      studentData.profilePic = "/uploads/" + req.file.filename;
    }

    const student = new Student(studentData);
    await student.save();

    const obj = student.toObject();
    addFullUrl(req, obj);
    res.status(201).json(obj);
  } catch (err) {
    console.error(err);
    if (err.code === 11000) {
      return res.status(400).json({ message: "Roll number must be unique" });
    }
    res.status(500).json({ message: "Server error while creating student" });
  }
});

// Update student
app.put("/api/students/:id", upload.single("profilePic"), async (req, res) => {
  try {
    const id = req.params.id;

    // Check for duplicate roll number
    if (req.body.rollNumber) {
      const exists = await Student.findOne({
        rollNumber: req.body.rollNumber,
        _id: { $ne: id },
      });
      if (exists)
        return res.status(400).json({ message: "Roll number must be unique" });
    }

    const updates = {
      name: req.body.name,
      age: req.body.age ? parseInt(req.body.age) : undefined,
      gender: req.body.gender,
      course: req.body.course,
      year: req.body.year,
      rollNumber: req.body.rollNumber,
    };

    if (req.file) {
      updates.profilePic = "/uploads/" + req.file.filename;
    }

    const updated = await Student.findByIdAndUpdate(id, updates, { new: true });
    if (!updated) return res.status(404).json({ message: "Student not found" });

    const obj = updated.toObject();
    addFullUrl(req, obj);
    res.json(obj);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error while updating student" });
  }
});

// Delete student
app.delete("/api/students/:id", async (req, res) => {
  try {
    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) return res.status(404).json({ message: "Student not found" });

    if (student.profilePic) {
      let picPath = student.profilePic;
      if (picPath.startsWith("http")) {
        try {
          picPath = new URL(picPath).pathname;
        } catch (e) {
          picPath = student.profilePic;
        }
      }
      const full = path.join(__dirname, picPath);
      fs.unlink(full, (err) => {
        /* ignore unlink errors */
      });
    }

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error while deleting student" });
  }
});

// ---------------- Start Server ----------------
app.listen(PORT, () =>
  console.log(`✅ Server running on http://localhost:${PORT}`)
);
