<div align="center">

# 🎓 EduSync — Smart Attendance & Risk Management System

[![Live Demo](https://img.shields.io/badge/🌐%20Live%20Website-edusync--attendance--system.onrender.com-0f766e?style=for-the-badge)](https://edusync-attendance-system.onrender.com)
[![Status](https://img.shields.io/badge/Status-Live%20on%20Render-16a34a?style=for-the-badge&logo=render&logoColor=white)](https://edusync-attendance-system.onrender.com/health)
[![MongoDB Atlas](https://img.shields.io/badge/Database-MongoDB%20Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)

[![Node.js](https://img.shields.io/badge/Node.js-Express.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Tailwind CSS](https://img.shields.io/badge/Frontend-HTML5%20%2B%20Tailwind%20CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![JWT](https://img.shields.io/badge/Auth-Role--Scoped%20JWT-000000?style=flat-square&logo=jsonwebtokens&logoColor=white)](https://jwt.io/)
[![SSE](https://img.shields.io/badge/Real--Time-SSE%20Live%20Sync-2563EB?style=flat-square&logo=lightning&logoColor=white)](#-real-time--anti-proxy-security)
[![Nodemailer](https://img.shields.io/badge/Email-Gmail%20SMTP%20OTP-EA4335?style=flat-square&logo=gmail&logoColor=white)](#-real-world-email-integration)
[![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)](LICENSE)

**EduSync** ek modern, full-stack, anti-proxy **Smart Attendance & Student Risk Management System** hai — jisme **Student**, **Teacher**, aur **Admin** portals **Real-Time SSE Sync**, **Blurred QR + Front-Camera Face Verification**, **Teacher Live GPS Geofencing**, aur **Cloud MongoDB Atlas** ke sath kaam karte hain.

🔗 **[Open Live Website → https://edusync-attendance-system.onrender.com](https://edusync-attendance-system.onrender.com)**

</div>

---

## 🌐 Live Deployment Links

| Resource | Link |
| :--- | :--- |
| 🚀 **Live Application (Login)** | **[https://edusync-attendance-system.onrender.com](https://edusync-attendance-system.onrender.com)** |
| 💚 **Health Check Endpoint** | **[https://edusync-attendance-system.onrender.com/health](https://edusync-attendance-system.onrender.com/health)** |
| 📦 **GitHub Repository** | **[aiml-athrav/smart-attendance-system](https://github.com/aiml-athrav/smart-attendance-system)** |

---

## ✨ Key Features

### 👨‍🎓 Student Portal
- 🔒 **Blurred Screenshot-Protected QR**: Active class QR student screen par blurred dikhta hai (screenshot share karna bekaar hai) aur raw code bina camera verification ke expose nahi hota.
- 🤳 **Front-Camera Face Auto-Verify & Auto-Fill PIN**: Live class start hote hi front camera face detect karke 4-digit session PIN automatically fill aur submit karta hai (rear camera projector QR scan fallback ke sath).
- 📊 **Live Overview Dashboard**: Total classes, Present, Absent, dynamic Attendance % progress ring, aur subject-wise attendance rings jo real-time SSE se turant update hote hain.
- 🎯 **Attendance Goal Calculator**: Target % set karke jaanein kitni classes lagani hain ya kitni miss kar sakte hain.
- 📅 **Attendance Calendar & Classmates**: Daily status markers, same-department classmates (alias-aware: `AIML` ↔ `Artificial Intelligence`), Notices, aur Complaints tracking.
- 📝 **Account Access Request & Gmail OTP Reset**: Login page se Admin ko naye account ki request bhejne aur Gmail OTP se password reset karne ki facility.

### 👩‍🏫 Teacher Portal
- 📱 **Local QR + 4-Digit Session PIN Generator**: Zero external dependency ke sath local `qrcode` data URL + random 4-digit PIN generate hota hai.
- ⏱️ **On Time (`Present`) vs Late QR (`Late`) Live Mode**: QR start karte waqt ya chalte session ke beech ek tap me QR ko **On Time** ya **Late QR** mode me switch karein.
- 📍 **Teacher Live GPS Geofencing**: Teacher ki live location lock hoti hai (`50m` / `100m` / `250m` / `500m` radius) aur student ki live location usi area se verify hoti hai.
- ⚡ **Today's Live Attendance & Department Students**: Assigned classes ke sabhi department students automatically sync hote hain, aur har student ke scan karte hi live list update hoti hai.
- 🗂️ **Attendance Logs & CSV Export**: Date-wise calendar logs, manual attendance correction (`present`/`late`/`absent`), aur CSV export.

### 🔑 Admin Portal
- 📡 **Live Today's Attendance Feed & Weekly Trends**: Sabhi departments aur classes ke real-time check-ins aur 7-day attendance trends chart.
- 🧠 **Student Dropout Risk Profiling**: Attendance, complaints, engagement, aur assignment gap par weighted risk scoring (`LOW` / `MEDIUM` / `HIGH`) + automated weekly alerts & interventions.
- ✅ **Account Request Approval & User Management**: Login page se aayi requests ko approve/reject karna, direct Student/Teacher add karna (quick class assignment ke sath), CSV bulk upload, aur per-student / department **Reset Attendance** controls.
- 🗓️ **Timetable Grid & Security Settings**: Weekly timetable CRUD + CSV upload, GPS/QR expiry settings, optional Campus IP CIDR toggle, aur Gmail SMTP Test button.

---

## 🛡️ Real-Time & Anti-Proxy Security

- ⚡ **Server-Sent Events (SSE)**: Attendance mark ya reset hote hi **Student, Teacher, aur Admin** teeno portals bina page refresh kiye live update hote hain.
- 🔐 **Multi-Tab Role-Scoped Auth**: Alag tabs me Student, Teacher, aur Admin tokens (`token_student`, `token_teacher`, `token_admin`) bina session overwrite kiye saath chalte hain.
- 🧭 **Smart Department Alias Sync**: `AIML` / `AI/ML` / `Artificial Intelligence`, `CS` / `Computer Science`, `IT` / `Information Technology`, `ECE` / `Electronics` sabhi portals me automatically match hote hain.

## 📧 Real-World Email Integration

`Nodemailer` (Gmail / SMTP) ke through:
- 📩 Student attendance mark hone par confirmation receipt email
- ⚠️ Weekly automated low-attendance & risk alert emails (`node-cron`)
- 🔑 6-digit Gmail OTP password reset & Admin account-approval / welcome emails

---

## 📸 Screenshots

| 🔐 Login Screen | 👨‍🎓 Student Dashboard |
| :---: | :---: |
| ![Login Page](screenshots/login.png) | ![Student Dashboard](screenshots/student_dashboard.png) |

| 👩‍🏫 Teacher Dashboard | 🔑 Admin Dashboard |
| :---: | :---: |
| ![Teacher Dashboard](screenshots/teacher_dashboard.png) | ![Admin Dashboard](screenshots/admin_dashboard.png) |

---

## 🛠️ Technology Stack

| Layer | Technology |
| :--- | :--- |
| 🎨 **Frontend** | HTML5, CSS3, Tailwind CSS (Custom HSL Palette), `html5-qrcode`, `face-api.js`, EventSource (SSE) |
| ⚙️ **Backend** | Node.js, Express.js, `qrcode`, `nodemailer`, `node-cron`, `multer`, `csv-parser` |
| 🗄️ **Database** | MongoDB Atlas (Mongoose ODM) |
| 🔑 **Auth & Security** | JWT (`Authorization: Bearer`), `bcryptjs`, Haversine GPS Geofencing, Optional IP CIDR Check |
| ☁️ **Hosting** | Render.com (`render.yaml` Blueprint) |

---

## 💻 Local Installation & Setup

1. **Repository Clone karein:**
   ```bash
   git clone https://github.com/aiml-athrav/smart-attendance-system.git
   cd smart-attendance-system
   ```

2. **Dependencies Install karein:**
   ```bash
   npm install
   ```

3. **Environment Variables (`.env`) Setup karein:**
   ```env
   PORT=5001
   NODE_ENV=development
   MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/edusync?retryWrites=true&w=majority
   JWT_SECRET=your_super_secret_jwt_key

   # Optional: Real Gmail SMTP
   EMAIL_HOST=smtp.gmail.com
   EMAIL_PORT=587
   EMAIL_USER=your_email@gmail.com
   EMAIL_PASS=your_16_char_gmail_app_password
   EMAIL_FROM=EduSync Attendance System
   ```

4. **Seed Database (Sirf First-Time Empty DB ke liye):**
   ```bash
   node seed.js
   node seed_classes.js
   ```

5. **Run Locally:**
   ```bash
   npm start
   ```
   Open **[http://localhost:5001](http://localhost:5001)** in your browser.

---

## ☁️ Cloud Deployment (Render + MongoDB Atlas)

Repository me **[render.yaml](render.yaml)** included hai:
1. **MongoDB Atlas** par free **M0 Cluster** banayein aur Network Access me `0.0.0.0/0` allow karein.
2. **Render.com** par **New → Blueprint** ya **Web Service** se GitHub repo connect karein (`Build: npm install`, `Start: node server.js`).
3. Render **Environment Variables** me `MONGODB_URI`, `JWT_SECRET`, aur Gmail SMTP keys set karke **Deploy** karein.
