const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/auth');
const checkRole = require('../middleware/role');
const checkGeolocation = require('../middleware/geolocation');
const validateIP = require('../middleware/ipValidation');
const Attendance = require('../models/Attendance');
const Class = require('../models/Class');
const attendanceController = require('../controllers/attendanceController');
const { buildDepartmentQuery, departmentsMatch } = require('../utils/departmentUtils');

router.get('/dashboard', verifyToken, checkRole('student'), async (req, res) => {
  try {
    const studentId = req.user._id;

    // Find all classes in the student's department (including aliases like AIML / Artificial Intelligence)
    const classes = await Class.find(buildDepartmentQuery(req.user.department)).populate('teacherId', 'name');
    
    // Find attendance records for this student
    const records = await Attendance.find({ studentId });

    const total = records.length;
    const present = records.filter(r => r.status === 'present' || r.status === 'late').length;
    const absent = records.filter(r => r.status === 'absent').length;
    const percentage = total > 0 ? Math.round((present / total) * 100) : 0;

    // Get attendance breakdown by subject
    const attendanceBySubject = classes.map(cls => {
      const clsRecords = records.filter(r => r.classId.toString() === cls._id.toString());
      const clsPresent = clsRecords.filter(r => r.status === 'present' || r.status === 'late').length;
      const clsTotal = clsRecords.length || 1;
      return {
        subject: cls.subject,
        percentage: Math.round((clsPresent / clsTotal) * 100),
        attended: clsPresent,
        total: clsRecords.length,
        teacher: cls.teacherId ? cls.teacherId.name : 'Unknown Faculty'
      };
    });

    // Fetch complaints info
    const Complaint = require('../models/Complaint');
    const resolvedComplaints = await Complaint.find({ sender: studentId, status: 'Resolved' }).populate('receiver', 'name');
    const pendingComplaintsCount = await Complaint.countDocuments({ sender: studentId, status: 'Pending' });

    res.json({
      attendanceStats: { total, present, absent, percentage },
      upcomingClasses: classes.map(cls => ({
        subject: cls.subject,
        time: `${cls.schedule.day} ${cls.schedule.startTime} - ${cls.schedule.endTime}`,
        dayOfWeek: cls.schedule.day,
        timeOnly: `${cls.schedule.startTime} - ${cls.schedule.endTime}`,
        teacher: cls.teacherId ? cls.teacherId.name : 'Dr. Faculty Member',
        room: cls.room,
        status: 'Upcoming'
      })),
      attendanceBySubject,
      classes, // raw classes for timetable mapping
      pendingComplaintsCount,
      resolvedComplaints: resolvedComplaints.map(c => ({
        _id: c._id,
        subject: c.subject,
        receiverName: c.receiverRole === 'admin' ? 'Admin' : (c.receiver ? c.receiver.name : 'Teacher')
      }))
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get attendance history for calendar
router.get('/attendance-history', verifyToken, checkRole('student'), async (req, res) => {
  try {
    const studentId = req.user._id;
    const records = await Attendance.find({ studentId })
      .populate({
        path: 'classId',
        populate: { path: 'teacherId', select: 'name' }
      })
      .sort({ date: 1 });
    res.json({ records });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Mark attendance endpoint with validations
router.post('/mark-attendance', verifyToken, checkRole('student'), checkGeolocation, validateIP, attendanceController.markAttendance);

// Get active QRs for student's department (without exposing raw QR code or PIN)
router.get('/active-qrs', verifyToken, checkRole('student'), async (req, res) => {
  try {
    const QRCode = require('../models/QRCode');
    const Class = require('../models/Class');
    const QRCodeLib = require('qrcode');

    const classQuery = buildDepartmentQuery(req.user.department);

    // Get all classes in the student's department (case-insensitive & alias-aware)
    const studentClasses = await Class.find(classQuery);
    const classIds = studentClasses.map(c => c._id);

    // Find active QRs for these classes
    const now = new Date();
    const rawActiveQRs = await QRCode.find({
      classId: { $in: classIds },
      status: { $ne: 'expired' },
      expiresAt: { $gt: now }
    })
      .populate('classId', 'name subject room department')
      .sort({ generatedAt: -1 });

    // Check which classes student has already marked today
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const todayMarks = await Attendance.find({
      studentId: req.user._id,
      classId: { $in: classIds },
      markedTime: { $gte: startOfDay }
    }).select('classId');
    const markedClassIds = new Set(todayMarks.map(m => m.classId.toString()));

    // Filter out orphaned QRs and build protected blurred-preview payloads
    const validQRs = rawActiveQRs.filter(qr => qr.classId);
    const activeQRs = await Promise.all(
      validQRs.map(async (qr) => {
        const previewImage = await QRCodeLib.toDataURL(`PROTECTED-SESSION-${qr._id}`, {
          width: 240,
          margin: 2,
          color: { dark: '#0f172a', light: '#ffffff' }
        });
        return {
          _id: qr._id,
          classId: qr.classId,
          expiresAt: qr.expiresAt,
          generatedAt: qr.generatedAt,
          attendanceStatus: qr.attendanceStatus || 'present',
          hasTeacherLocation: Boolean(qr.geoRequired && qr.location),
          alreadyMarked: markedClassIds.has(qr.classId._id.toString()),
          previewImage
        };
      })
    );

    res.json({ activeQRs, serverTime: now.getTime() });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Unlock session PIN/QR code only after front-camera live face verification on student device
router.post('/unlock-qr-code', verifyToken, checkRole('student'), async (req, res) => {
  try {
    const QRCode = require('../models/QRCode');
    const Class = require('../models/Class');
    const { qrId, faceVerified } = req.body;

    if (!qrId || !faceVerified) {
      return res.status(400).json({ error: 'Live camera face verification is required to unlock code' });
    }

    const qrRecord = await QRCode.findById(qrId);
    if (!qrRecord || qrRecord.status === 'expired' || new Date() > qrRecord.expiresAt) {
      return res.status(400).json({ error: 'QR session has expired' });
    }

    const classInfo = await Class.findById(qrRecord.classId);
    if (!classInfo) {
      return res.status(404).json({ error: 'Class not found' });
    }

    if (req.user.department && classInfo.department && !departmentsMatch(req.user.department, classInfo.department)) {
      return res.status(403).json({ error: 'You are not enrolled in this class department' });
    }

    res.json({
      pin: qrRecord.pin,
      qrCode: qrRecord.code,
      classId: qrRecord.classId
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get classmates (students in the same department)
router.get('/classmates', verifyToken, checkRole('student'), async (req, res) => {
  try {
    const User = require('../models/User');
    const classmates = await User.find({
      role: 'student',
      ...buildDepartmentQuery(req.user.department)
    }).select('name email rollNo profilePic phone department').sort({ rollNo: 1 });
    res.json({ classmates });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
