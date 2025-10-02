// public/app.js

// ----------------- DOM Elements -----------------
const form = document.getElementById('studentForm');
const nameInput = document.getElementById('name');
const ageInput = document.getElementById('age');
const genderSelect = document.getElementById('gender');
const courseSelect = document.getElementById('course');
const yearSelect = document.getElementById('year');
const rollInput = document.getElementById('rollNumber');
const profilePicInput = document.getElementById('profilePic');
const container = document.querySelector('.table-wrap');
const themeToggle = document.getElementById('themeToggle');

let allStudents = [];
let editingId = null;

const courses = [
  "BA English", "BA Tamil", "BA Economics", "BBA", "B.COM",
  "BSc Information Technology", "BSc Computer Science", "BSc Maths", "BSc Physics",
  "MA Tamil", "MA English", "M.COM"
];

// ----------------- Input Validations -----------------
nameInput.addEventListener('input', () => {
  nameInput.value = nameInput.value.replace(/[^a-zA-Z\s]/g, '');
});

rollInput.addEventListener('input', () => {
  rollInput.value = rollInput.value.replace(/\D/g, '');
  if (rollInput.value.length > 8) rollInput.value = rollInput.value.slice(0, 8);
});

// ----------------- Dynamic Year Options -----------------
courseSelect.addEventListener('change', () => {
  const course = courseSelect.value;
  yearSelect.innerHTML = '<option value="">Select Year</option>';
  let years = ["1st Year","2nd Year","3rd Year"];
  if (["MA Tamil","MA English","M.COM"].includes(course)) years = ["1st Year","2nd Year"];
  years.forEach(y => {
    const opt = document.createElement('option');
    opt.value = y;
    opt.textContent = y;
    yearSelect.appendChild(opt);
  });
});

// ----------------- Fetch Students -----------------
async function fetchStudents() {
  try {
    const res = await fetch('/api/students');
    if (!res.ok) throw new Error('Failed to fetch students');
    allStudents = await res.json();
    renderCourses();
  } catch (err) {
    console.error("Error fetching students:", err);
  }
}

// ----------------- Add/Edit Student -----------------
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  if (rollInput.value.length < 6 || rollInput.value.length > 8) {
    alert("Roll number must be between 6 and 8 digits.");
    return;
  }

  const formData = new FormData(form);

  try {
    let res;
    if (editingId) {
      // update
      res = await fetch(`/api/students/${editingId}`, {
        method: "PUT",
        body: formData
      });
    } else {
      // create
      res = await fetch("/api/students", {
        method: "POST",
        body: formData
      });
    }

    let data;
    try { data = await res.json(); } catch (_) { data = null; }

    if (!res.ok) {
      const msg = (data && data.message) ? data.message : "Error saving student";
      alert(msg);
      return;
    }

    alert("✅ Student saved successfully!");
    form.reset();
    yearSelect.innerHTML = '<option value="">Select Year</option>';
    editingId = null;
    await fetchStudents();

  } catch (err) {
    console.error(err);
    alert("Something went wrong while saving student.");
  }
});

// ----------------- Edit/Delete -----------------
async function editStudent(id) {
  const student = allStudents.find(s => s._id === id);
  if (!student) return alert('Student not found');

  nameInput.value = student.name || '';
  ageInput.value = student.age || '';
  genderSelect.value = student.gender || '';
  courseSelect.value = student.course || '';
  courseSelect.dispatchEvent(new Event('change'));
  yearSelect.value = student.year || '';
  rollInput.value = student.rollNumber || '';

  editingId = id;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function deleteStudent(id) {
  if (!confirm("Are you sure you want to delete this student?")) return;
  try {
    const res = await fetch(`/api/students/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) {
      alert(data.message || 'Error deleting student');
      return;
    }
    await fetchStudents();
  } catch (err) {
    console.error('Delete error:', err);
    alert('Something went wrong while deleting the student.');
  }
}

// ----------------- Render Courses -----------------
function renderCourses() {
  container.innerHTML = '';

  courses.forEach(course => {
    const courseDiv = document.createElement('div');
    courseDiv.classList.add('course');

    const courseTitle = document.createElement('h3');
    courseTitle.textContent = course;
    courseTitle.style.cursor = 'pointer';
    courseDiv.appendChild(courseTitle);

    const yearContainer = document.createElement('div');
    yearContainer.classList.add('year-container');
    yearContainer.style.display = 'none';
    courseDiv.appendChild(yearContainer);

    let years = ["1st Year","2nd Year","3rd Year"];
    if (["MA Tamil","MA English","M.COM"].includes(course)) years = ["1st Year","2nd Year"];

    years.forEach(year => {
      const yearDiv = document.createElement('div');
      yearDiv.classList.add('year');
      yearDiv.style.cursor = 'pointer';
      yearDiv.textContent = year;

      yearDiv.addEventListener('click', () => renderStudentListPage(course, year));
      yearContainer.appendChild(yearDiv);
    });

    courseTitle.addEventListener('click', () => {
      yearContainer.style.display = yearContainer.style.display === 'none' ? 'block' : 'none';
    });

    container.appendChild(courseDiv);
  });
}

// ----------------- Student List Page -----------------
function renderStudentListPage(course, year) {
  container.innerHTML = '';

  const backBtn = document.createElement('button');
  backBtn.textContent = '← Back';
  backBtn.classList.add('back-btn');
  backBtn.addEventListener('click', renderCourses);
  container.appendChild(backBtn);

  const title = document.createElement('h2');
  title.textContent = `${course} - ${year}`;
  container.appendChild(title);

  const studentListDiv = document.createElement('div');
  container.appendChild(studentListDiv);

  const studentsInGroup = allStudents.filter(s => s.course === course && s.year === year);

  if(studentsInGroup.length === 0) {
    const msg = document.createElement('p');
    msg.textContent = "No students enrolled";
    msg.style.fontStyle = 'italic';
    msg.style.color = '#555';
    studentListDiv.appendChild(msg);
  } else {
    studentsInGroup.forEach(s => {
      const nameDiv = document.createElement('div');
      nameDiv.classList.add('student-name');
      nameDiv.textContent = s.name;
      nameDiv.style.cursor = 'pointer';

      nameDiv.addEventListener('click', () => renderStudentDashboard(s));

      studentListDiv.appendChild(nameDiv);
    });
  }
}

// ----------------- Student Dashboard Page -----------------
function renderStudentDashboard(student) {
  container.innerHTML = '';

  const backBtn = document.createElement('button');
  backBtn.textContent = '← Back';
  backBtn.classList.add('back-btn');
  backBtn.addEventListener('click', () => renderStudentListPage(student.course, student.year));
  container.appendChild(backBtn);

  const title = document.createElement('h2');
  title.textContent = `${student.name}'s Dashboard`;
  title.classList.add('dashboard-title');
  container.appendChild(title);

  const dashboard = document.createElement('div');
  dashboard.classList.add('student-dashboard');
  dashboard.innerHTML = `
    <div class="card profile-card">
      <div class="profile-header">
        <img src="${student.profilePic || 'default-avatar.png'}" 
             alt="Profile Picture" class="profile-pic">
        <h3>${student.name}</h3>
      </div>
      <div class="profile-info">
        <p><strong>Roll Number:</strong> ${student.rollNumber}</p>
        <p><strong>Age:</strong> ${student.age || '-'}</p>
        <p><strong>Gender:</strong> ${student.gender || '-'}</p>
      </div>
    </div>

    <div class="card academic-card">
      <h3>📘 Academic Info</h3>
      <p><strong>Course:</strong> ${student.course}</p>
      <p><strong>Year:</strong> ${student.year}</p>
    </div>

    <div class="card action-card">
      <h3>⚙️ Actions</h3>
      <button id="editBtn" class="btn edit-btn">✏️ Edit</button>
      <button id="deleteBtn" class="btn delete-btn">🗑️ Delete</button>
    </div>
  `;
  container.appendChild(dashboard);

  document.getElementById('editBtn').addEventListener('click', () => {
    editStudent(student._id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  document.getElementById('deleteBtn').addEventListener('click', async () => {
    await deleteStudent(student._id);
  });
}

// ----------------- Theme Toggle -----------------
themeToggle.addEventListener('click', () => {
  document.body.classList.toggle('dark-mode');
  themeToggle.textContent = document.body.classList.contains('dark-mode') 
    ? '☀️ Light Mode' 
    : '🌙 Dark Mode';
});

// ----------------- Initialize -----------------
fetchStudents();


