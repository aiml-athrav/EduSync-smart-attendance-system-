<div align="center">

# 🎓 EduSync — Smart Attendance & Risk Analytics Platform

**Real-time, anti-proxy campus attendance system powered by Blurred QR, Front-Camera Face Verification, Teacher Live GPS Geofencing, and SSE Live Sync.**

[![Live Website](https://img.shields.io/badge/🌐%20Live%20Demo-edusync--attendance--system.onrender.com-0f766e?style=for-the-badge)](https://edusync-attendance-system.onrender.com)
[![Health](https://img.shields.io/badge/Status-Live-16a34a?style=for-the-badge&logo=render&logoColor=white)](https://edusync-attendance-system.onrender.com/health)
[![MongoDB Atlas](https://img.shields.io/badge/Cloud%20DB-MongoDB%20Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)

![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/UI-Tailwind%20CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![SSE](https://img.shields.io/badge/Sync-Real--Time%20SSE-2563EB?style=flat-square)
![JWT](https://img.shields.io/badge/Auth-Role--Scoped%20JWT-111827?style=flat-square&logo=jsonwebtokens&logoColor=white)
![Gmail SMTP](https://img.shields.io/badge/Alerts-Gmail%20SMTP-EA4335?style=flat-square&logo=gmail&logoColor=white)
[![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)](LICENSE)

[🚀 **Launch Live App**](https://edusync-attendance-system.onrender.com) · [💚 **API Health**](https://edusync-attendance-system.onrender.com/health) · [📦 **Repository**](https://github.com/aiml-athrav/EduSync-smart-attendance-system-)

</div>

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    subgraph Clients["Role-Scoped Web Portals"]
        S["👨‍🎓 Student Portal"]
        T["👩‍🏫 Teacher Portal"]
        A["🔑 Admin Portal"]
    end

    subgraph Core["Express.js API & Security Layer"]
        AUTH["🔐 JWT & Role Guard"]
        GEO["📍 Teacher Live GPS + IP Check"]
        SSE["⚡ SSE Realtime Bus"]
        RISK["🧠 Risk & Cron Engine"]
        MAIL["📧 Gmail SMTP (Nodemailer)"]
    end

    DB[("☁️ MongoDB Atlas (edusync)")]

    S & T & A -->|HTTPS + Bearer JWT| AUTH
    AUTH --> GEO
    GEO --> DB
    AUTH --> DB
    DB -->|Mark / Reset Event| SSE
    SSE -.->|Instant Live UI Push| S & T & A
    RISK --> DB
    RISK --> MAIL
```

---

## 🔄 Anti-Proxy Attendance Flow

```mermaid
sequenceDiagram
    actor Teacher
    participant Server as Express + MongoDB Atlas
    actor Student
    actor Admin

    Teacher->>Server: Start Class QR + Mode (On Time / Late) + Live GPS
    Server-->>Teacher: Local QR Image + 4-Digit PIN + Geofence Locked
    Server-->>Student: Blurred QR Preview (Screenshot Protected, Code Hidden)
    Student->>Student: Front Camera Detects Live Face
    Student->>Server: Unlock Session Code + Live GPS Coordinates
    Server->>Server: Verify Distance <= Teacher Radius + Session Mode
    Server-->>Student: Auto-Fill PIN & Mark (PRESENT / LATE) + Email Receipt
    Server-->>Teacher: ⚡ SSE Live Push -> Today's Attendance & Ticker
    Server-->>Admin: ⚡ SSE Live Push -> Live Feed, Trends & Risk Score
```

---

## 🧩 Portal Matrix

| Module | 👨‍🎓 Student | 👩‍🏫 Teacher | 🔑 Admin |
| :--- | :---: | :---: | :---: |
| **Attendance Capture** | Blurred QR + Front-Cam Face Auto-Fill / Rear QR | Local QR + 4-Digit PIN + `On Time` / `Late` Live Switch | Global Live Feed + Per-Student / Dept Reset |
| **Location & Access** | Verified vs Teacher Live GPS | Locks Live Classroom Geofence (`50m–500m`) | Optional IP CIDR Toggle + Threshold Settings |
| **Live Sync (SSE)** | Stats, Progress Rings & Calendar | Today's Live Attendance + Active Check-in Ticker | Live Attendance Feed + 7-Day Trends Chart |
| **Academics & People** | Schedule, Classmates (`AIML` ↔ `AI` Sync), Goal Calc | Auto-Synced Department Students + CSV Export | Account Request Approvals, CSV Import, Class Assign |
| **Alerts & Support** | Notices, Complaints, Gmail OTP Reset | Post Notices, Resolve Student Complaints | Risk Profiling, Interventions, Weekly Email Alerts |

---

## 🧠 Student Dropout Risk Weighting

```mermaid
pie showData
    title Weighted Risk Score Formula (0 - 100)
    "Absence Rate" : 35
    "Assignment Marks Drop" : 20
    "Complaint Volume" : 15
    "Engagement Drop" : 15
    "Peer Performance Gap" : 15
```

| Risk Band | Score Range | Automated Action |
| :--- | :---: | :--- |
| 🟢 **LOW (`GREEN`)** | `0 – 30` | Normal academic standing |
| 🟡 **MEDIUM (`YELLOW`)** | `31 – 60` | Weekly warning notice + Gmail alert |
| 🔴 **HIGH (`RED`)** | `61 – 100` | Priority alert + Admin Mentor Intervention |

---

## 📸 Interface Preview

| 🔐 Login & Account Request | 👨‍🎓 Student Dashboard |
| :---: | :---: |
| ![Login Screen](screenshots/login.png) | ![Student Dashboard](screenshots/student_dashboard.png) |

| 👩‍🏫 Teacher Dashboard | 🔑 Admin Dashboard |
| :---: | :---: |
| ![Teacher Dashboard](screenshots/teacher_dashboard.png) | ![Admin Dashboard](screenshots/admin_dashboard.png) |

---

## 🛠️ Tech Stack

| Layer | Stack |
| :--- | :--- |
| **Frontend** | HTML5, Tailwind CSS, `html5-qrcode`, `face-api.js`, `EventSource` (SSE) |
| **Backend** | Node.js, Express.js, `qrcode`, `nodemailer`, `node-cron`, `multer`, `csv-parser` |
| **Database & Auth** | MongoDB Atlas (Mongoose), Role-Scoped JWT, `bcryptjs` |
| **Deployment** | Render Web Service ([render.yaml](render.yaml)) |

---

## ⚡ Quick Start

```bash
git clone https://github.com/aiml-athrav/EduSync-smart-attendance-system-.git
cd EduSync-smart-attendance-system-
npm install
```

Create `.env`:

```env
PORT=5001
NODE_ENV=development
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/edusync?retryWrites=true&w=majority
JWT_SECRET=your_jwt_secret
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_gmail_app_password
EMAIL_FROM=EduSync Attendance System
```

```bash
# Seed only on a fresh empty database
node seed.js && node seed_classes.js

# Start server
npm start
```
