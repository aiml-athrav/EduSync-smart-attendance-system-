const Class = require('../models/Class');
const Attendance = require('../models/Attendance');
const QRCodeModel = require('../models/QRCode');
const CollegeConfig = require('../models/CollegeConfig');
const crypto = require('crypto');
const QRCodeLib = require('qrcode');
const { sendAttendanceConfirmationEmail } = require('../services/emailService');
const { buildDepartmentQuery } = require('../utils/departmentUtils');
const { emitAttendanceUpdate } = require('../services/realtimeBus');

exports.generateQR = async (req, res) => {
  try {
    const { classId } = req.body;
    if (!classId) {
      return res.status(400).json({ error: 'Class ID is required' });
    }

    const classInfo = await Class.findById(classId);
    if (!classInfo) {
      return res.status(404).json({ error: 'Class not found' });
    }

    // Verify teacher owns the class
    if (classInfo.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Unauthorized to generate QR for this class' });
    }

    const config = await CollegeConfig.findOne();
    const parsedDuration = Number(req.body.durationSeconds);
    const expirySeconds = Number.isFinite(parsedDuration) && parsedDuration > 0
      ? Math.round(parsedDuration)
      : (config ? config.qrExpirySeconds : 15);

    // Expire any previously active QR codes for this class so only the latest session is active
    await QRCodeModel.updateMany(
      { classId, status: 'active' },
      { $set: { status: 'expired' } }
    );

    // Generate unique code and 4-digit session PIN
    const code = crypto.randomBytes(16).toString('hex');
    const pin = String(Math.floor(1000 + Math.random() * 9000));
    const expiresAt = new Date(Date.now() + expirySeconds * 1000);

    // Capture teacher's live location if provided
    const lat = Number(req.body.latitude);
    const lon = Number(req.body.longitude);
    const reqRadius = Number(req.body.radius);
    const hasLiveLocation =
      req.body.latitude !== undefined &&
      req.body.longitude !== undefined &&
      Number.isFinite(lat) &&
      Number.isFinite(lon);

    const allowedRadius =
      Number.isFinite(reqRadius) && reqRadius > 0
        ? Math.round(reqRadius)
        : (config && config.location && config.location.radius ? config.location.radius : 100);

    // Determine QR attendance mode ('present' = On Time, 'late' = Late QR)
    const rawStatus = String(req.body.attendanceStatus || '').trim().toLowerCase();
    const attendanceStatus = rawStatus === 'late' ? 'late' : 'present';

    // Save QR to DB
    const qrRecordData = {
      classId,
      code,
      pin,
      expiresAt,
      status: 'active',
      attendanceStatus
    };

    if (hasLiveLocation) {
      qrRecordData.location = {
        latitude: lat,
        longitude: lon,
        radius: allowedRadius
      };
      qrRecordData.geoRequired = true;
    }

    const qrRecord = new QRCodeModel(qrRecordData);
    await qrRecord.save();

    // Generate QR image locally as a data URL (no external API dependency)
    const qrCodeUrl = await QRCodeLib.toDataURL(code, {
      width: 300,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff'
      }
    });

    const minutes = Math.floor(expirySeconds / 60);
    const seconds = expirySeconds % 60;
    const expiresIn = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

    res.json({
      qrId: qrRecord._id,
      qrCode: qrCodeUrl,
      code,
      pin,
      attendanceStatus: qrRecord.attendanceStatus,
      durationSeconds: expirySeconds,
      expiresAt: expiresAt.getTime(),
      expiresIn: expiresIn,
      location: qrRecord.geoRequired ? qrRecord.location : null
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate QR: ' + error.message });
  }
};

exports.markAttendance = async (req, res) => {
  try {
    const { qrCode, pin, latitude, longitude, wifiSSID } = req.body;
    const studentId = req.user._id;

    let classId;
    let resolvedStatus = 'present';

    if (qrCode) {
      // Validate QR code
      const qrRecord = await QRCodeModel.findOne({ code: String(qrCode).trim() });
      if (!qrRecord) {
        return res.status(400).json({ error: 'Invalid QR Code' });
      }

      if (qrRecord.status === 'expired' || new Date() > qrRecord.expiresAt) {
        if (qrRecord.status !== 'expired') {
          qrRecord.status = 'expired';
          await qrRecord.save();
        }
        return res.status(400).json({ error: 'QR Code has expired' });
      }

      classId = qrRecord.classId;
      resolvedStatus = qrRecord.attendanceStatus === 'late' ? 'late' : 'present';
      qrRecord.usedCount += 1;
      await qrRecord.save();
    } else if (pin) {
      // Validate active session 4-digit PIN for a class in the student's department (including aliases)
      const deptClasses = await Class.find(buildDepartmentQuery(req.user.department));
      const deptClassIds = deptClasses.map(c => c._id);

      const qrRecord = await QRCodeModel.findOne({
        pin: String(pin).trim(),
        classId: { $in: deptClassIds },
        status: { $ne: 'expired' },
        expiresAt: { $gt: new Date() }
      }).sort({ generatedAt: -1 });

      if (!qrRecord) {
        return res.status(400).json({ error: 'Invalid or expired class PIN' });
      }

      classId = qrRecord.classId;
      resolvedStatus = qrRecord.attendanceStatus === 'late' ? 'late' : 'present';
      qrRecord.usedCount += 1;
      await qrRecord.save();
    } else {
      return res.status(400).json({ error: 'Either QR Code or PIN is required' });
    }

    // Check if already marked today
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const alreadyMarked = await Attendance.findOne({
      studentId,
      classId,
      markedTime: { $gte: startOfDay }
    });

    if (alreadyMarked) {
      return res.status(400).json({ error: 'Attendance already marked for this class today' });
    }

    // Save attendance record
    const attendanceRecord = new Attendance({
      studentId,
      classId,
      date: new Date(),
      status: resolvedStatus,
      markedBy: qrCode ? 'qr' : 'pin',
      ipAddress: req.ip || '127.0.0.1',
      location: {
        latitude,
        longitude,
        accuracy: 10
      },
      wifiSSID: wifiSSID || 'Unknown_WiFi',
      deviceInfo: req.headers['user-agent'] || 'Unknown Device'
    });

    await attendanceRecord.save();

    const classObj = await Class.findById(classId);

    // Broadcast live update to Teacher, Student, and Admin portals
    emitAttendanceUpdate({
      studentId: String(studentId),
      studentName: req.user ? req.user.name : 'Student',
      rollNo: req.user ? req.user.rollNo : '',
      department: req.user ? req.user.department : (classObj ? classObj.department : ''),
      classId: String(classId),
      teacherId: classObj && classObj.teacherId ? String(classObj.teacherId) : '',
      subject: classObj ? classObj.subject : 'Class',
      className: classObj ? classObj.name : '',
      status: attendanceRecord.status,
      markedBy: attendanceRecord.markedBy,
      markedTime: attendanceRecord.markedTime
    });

    // Send non-blocking confirmation email to student's real email
    if (req.user && req.user.email) {
      sendAttendanceConfirmationEmail({
        to: req.user.email,
        name: req.user.name,
        subjectName: classObj ? classObj.subject : 'Class',
        className: classObj ? classObj.name : '',
        markedBy: attendanceRecord.markedBy,
        markedTime: attendanceRecord.markedTime
      }).catch(err => console.error('Attendance email failed:', err.message));
    }

    res.json({
      success: true,
      status: attendanceRecord.status,
      message: attendanceRecord.status === 'late'
        ? 'Attendance marked as LATE!'
        : 'Attendance marked successfully!'
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to mark attendance: ' + error.message });
  }
};
