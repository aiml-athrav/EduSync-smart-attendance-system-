const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const verifyToken = require('../middleware/auth');
const checkRole = require('../middleware/role');
const checkGeolocation = require('../middleware/geolocation');
const validateIP = require('../middleware/ipValidation');
const User = require('../models/User');
const attendanceController = require('../controllers/attendanceController');
const { attendanceBus } = require('../services/realtimeBus');

// Real-time Server-Sent Events (SSE) stream for Student, Teacher, and Admin portals
router.get('/stream', async (req, res) => {
  try {
    const token = req.query.token || (req.headers.authorization && req.headers.authorization.startsWith('Bearer ') ? req.headers.authorization.split(' ')[1] : '');
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('_id role department');
    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    res.write(`event: connected\ndata: ${JSON.stringify({ role: user.role })}\n\n`);

    const onAttendance = (payload) => {
      res.write(`event: attendance\ndata: ${JSON.stringify(payload)}\n\n`);
    };

    attendanceBus.on('attendance', onAttendance);

    const heartbeat = setInterval(() => {
      res.write(': ping\n\n');
    }, 25000);

    req.on('close', () => {
      clearInterval(heartbeat);
      attendanceBus.off('attendance', onAttendance);
    });
  } catch (error) {
    return res.status(403).json({ error: 'Invalid or expired stream token' });
  }
});

router.post('/generate-qr', verifyToken, checkRole('teacher'), attendanceController.generateQR);
router.post('/mark-attendance', verifyToken, checkRole('student'), checkGeolocation, validateIP, attendanceController.markAttendance);

module.exports = router;
