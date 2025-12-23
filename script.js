let employees = [];
let currentUser = null;
let currentRole = null;
let isClockedIn = false;
const OPENAI_KEY = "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";

// تحميل البيانات والجلسة
window.onload = function () {
  employees = JSON.parse(localStorage.getItem("employees") || "[]");
  const session = JSON.parse(localStorage.getItem("session") || "null");

  if (session) {
    currentRole = session.role;
    if (currentRole === "admin") {
      document.getElementById("loginPage").style.display = "none";
      document.getElementById("adminDashboard").style.display = "flex";
    } else {
      currentUser = employees.find(e => e.username === session.username);
      if (currentUser) {
        document.getElementById("loginPage").style.display = "none";
        document.getElementById("employeeDashboard").style.display = "flex";
        startCamera();
      }
    }
  }
  renderEmployeeTable();
};

// تسجيل الدخول
function login() {
  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value.trim();
  const role = document.getElementById('role').value;

  if (!username || !password) { showToast("أدخل اسم المستخدم وكلمة المرور", "error"); return; }

  if (role === "employee") {
    const user = employees.find(e => e.username === username && e.password === password);
    if (!user) { showToast("بيانات الموظف غير صحيحة", "error"); return; }

    currentUser = user;
    currentRole = "employee";
    localStorage.setItem("session", JSON.stringify({ role: "employee", username }));

    document.getElementById('loginPage').style.display = 'none';
    document.getElementById('employeeDashboard').style.display = 'flex';
    startCamera();

    // موقع الموظف
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(pos => {
        user.lastLocation = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
        save();
      });
    }

  } else {
    currentRole = "admin";
    localStorage.setItem("session", JSON.stringify({ role: "admin", username }));
    document.getElementById('loginPage').style.display = 'none';
    document.getElementById('adminDashboard').style.display = 'flex';
  }

  renderEmployeeTable();
}

// تسجيل الخروج
function logout() {
  localStorage.removeItem("session");
  currentUser = null;
  currentRole = null;
  isClockedIn = false;
  location.reload();
}

// الكاميرا
function startCamera() {
  const video = document.getElementById('video');
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    navigator.mediaDevices.getUserMedia({ video: true })
      .then(stream => { video.srcObject = stream; })
      .catch(() => showToast("لا يمكن الوصول للكاميرا", "error"));
  }
}

// التقاط صورة الموظف
function takePhoto() {
  if (!currentUser) return showToast("لم يتم تسجيل الدخول", "error");

  const canvas = document.getElementById('canvas');
  const video = document.getElementById('video');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);

  const imageData = canvas.toDataURL('image/png');
  currentUser.imageData = imageData;
  save();
  showToast("تم التقاط الصورة", "success");

  // تحقق AI (محاكاة)
  checkEmployeeFace("وصف عام لصورة الموظف");
}

// تحقق AI (محاكاة)
function checkEmployeeFace(desc) {
  showToast("تم التحقق من الوجه بنجاح ✅", "success");
}

// تسجيل حضور وخروج
function clockIn() {
  if (!currentUser) return showToast("لم يتم تسجيل الدخول", "error");
  if (!isClockedIn) {
    isClockedIn = true;
    currentUser.present++;
    save();
    showToast("تم تسجيل الحضور ⏱️", "success");
  } else showToast("لقد سجلت حضورك مسبقًا", "error");
}

function clockOut() {
  if (!currentUser) return showToast("لم يتم تسجيل الدخول", "error");
  if (isClockedIn) {
    isClockedIn = false;
    save();
    showToast("تم تسجيل الخروج 👋", "success");
  } else showToast("لم تسجل حضورك بعد", "error");
}

// حفظ البيانات وتحديث جدول المدير
function save() {
  localStorage.setItem("employees", JSON.stringify(employees));
  renderEmployeeTable();
}

// عرض رسائل Toast
function showToast(msg, type="success") {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.className = `show ${type}`;
  setTimeout(()=> t.className="", 3000);
}

// إضافة موظف جديد
function addEmployee() {
  const name = document.getElementById("newEmployeeName").value.trim();
  const username = document.getElementById("newEmployeeUsername").value.trim();
  const password = document.getElementById("newEmployeePassword").value.trim();
  const imageFile = document.getElementById("newEmployeeImage").files[0];

  if (!name || !username || !password || !imageFile) return showToast("الرجاء إدخال جميع الحقول واختيار صورة", "error");
  if (employees.some(emp => emp.username === username)) return showToast("اسم المستخدم موجود", "error");

  const reader = new FileReader();
  reader.onload = function (e) {
    employees.push({ name, username, password, imageData: e.target.result, present:0, absent:0, rating:"جديد", lastLocation:null });
    save();
    document.getElementById("newEmployeeName").value = "";
    document.getElementById("newEmployeeUsername").value = "";
    document.getElementById("newEmployeePassword").value = "";
    document.getElementById("newEmployeeImage").value = "";
    showToast("تم إضافة الموظف!", "success");
  };
  reader.readAsDataURL(imageFile);
}

// عرض الموظفين للمدير
function renderEmployeeTable() {
  const tbody = document.getElementById("employeeTable");
  if (!tbody) return;
  tbody.innerHTML = "";
  employees.forEach((emp, idx) => {
    const loc = emp.lastLocation ? `${emp.lastLocation.latitude}, ${emp.lastLocation.longitude}` : "-";
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${emp.name}</td><td>${emp.username}</td><td>${emp.present}</td><td>${emp.absent}</td><td>${emp.rating}</td><td>${loc}</td><td><button class="btn-primary" onclick="viewEmployee(${idx})">عرض</button></td>`;
    tbody.appendChild(tr);
  });
}

// عرض بيانات موظف
function viewEmployee(idx) {
  const emp = employees[idx];
  let info = `اسم الموظف: ${emp.name}\nالحضور: ${emp.present}\nالغياب: ${emp.absent}\nالتقييم: ${emp.rating}\nآخر موقع: ${emp.lastLocation ? emp.lastLocation.latitude + ", " + emp.lastLocation.longitude : "-"}`;
  if (emp.imageData) {
    const win = window.open("");
    win.document.write(`<h3>${info}</h3><img src="${emp.imageData}" style="max-width:300px;">`);
  } else alert(info);
}

// التقارير
function generateReport() {
  let content = "";
  employees.forEach(emp => {
    content += `<p>${emp.name}: حضور ${emp.present}, غياب ${emp.absent}, تقييم ${emp.rating}, آخر موقع: ${emp.lastLocation ? emp.lastLocation.latitude + ", " + emp.lastLocation.longitude : "-"}</p>`;
  });
  document.getElementById("reportContent").innerHTML = content;
}