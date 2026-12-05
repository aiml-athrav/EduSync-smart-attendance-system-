const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const AccountRequest = require('../models/AccountRequest');
const { sendOtpEmail, sendWelcomeEmail, isEmailConfigured } = require('../services/emailService');

exports.login = async (req, res) => {
  try {
    const { email, password, role } = req.body;
    if (!email || !password || !role) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const cleanEmail = String(email).trim();
    const escapedEmail = cleanEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const user = await User.findOne({
      email: { $regex: new RegExp(`^${escapedEmail}$`, 'i') },
      role
    });
    if (!user) {
      const pendingReq = await AccountRequest.findOne({
        email: cleanEmail.toLowerCase(),
        role,
        status: 'Pending'
      });
      if (pendingReq) {
        return res.status(403).json({ error: 'Your account request is pending Admin approval.' });
      }
      return res.status(401).json({ error: 'Invalid credentials or role' });
    }

    if (user.isActive === false) {
      return res.status(403).json({ error: 'Your account is deactivated. Contact Admin.' });
    }

    let isMatch = false;
    try {
      isMatch = await bcrypt.compare(password, user.password);
    } catch (err) {
      isMatch = false;
    }

    if (!isMatch) {
      isMatch = (password === user.password);
    }

    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Create JWT
    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
      expiresIn: '24h'
    });

    res.json({
      token,
      role: user.role,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        department: user.department,
        rollNo: user.rollNo,
        experienceStartDate: user.experienceStartDate,
        profilePic: user.profilePic || ''
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Login failed: ' + error.message });
  }
};

exports.register = async (req, res) => {
  try {
    const { name, email, rollNo, password, role, department } = req.body;
    if (!name || !email || !password || !role || !department) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      name,
      email,
      rollNo: role === 'student' ? rollNo : null,
      password: hashedPassword,
      role,
      department
    });

    await newUser.save();

    // Non-blocking welcome email for real email users
    sendWelcomeEmail({ to: newUser.email, name: newUser.name, role: newUser.role, password })
      .catch(err => console.error('Welcome email failed:', err.message));

    res.status(201).json({
      message: 'User registered successfully',
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Registration failed: ' + error.message });
  }
};

exports.logout = (req, res) => {
  res.json({ message: 'Logged out successfully' });
};

exports.verifyToken = (req, res) => {
  res.json({ valid: true, user: req.user });
};

exports.forgotPassword = async (req, res) => {
  try {
    const { email, role } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    if (!isEmailConfigured()) {
      return res.status(503).json({
        error: 'Real email is not configured on the server yet. Please set EMAIL_USER and EMAIL_PASS in .env.'
      });
    }

    const query = { email: String(email).trim() };
    if (role) query.role = role;

    const user = await User.findOne(query);
    if (!user) {
      return res.status(404).json({ error: 'No account found with this email and role' });
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    user.resetOtp = otp;
    user.resetOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    await sendOtpEmail({
      to: user.email,
      name: user.name,
      otp,
      purpose: 'Password Reset'
    });

    res.json({ message: `OTP sent to ${user.email}. Valid for 10 minutes.` });
  } catch (error) {
    res.status(500).json({ error: 'Failed to send OTP email: ' + error.message });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { email, role, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) {
      return res.status(400).json({ error: 'Email, OTP, and new password are required' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const query = { email: String(email).trim() };
    if (role) query.role = role;

    const user = await User.findOne(query);
    if (!user || !user.resetOtp || user.resetOtp !== String(otp).trim()) {
      return res.status(400).json({ error: 'Invalid OTP' });
    }

    if (!user.resetOtpExpires || new Date() > user.resetOtpExpires) {
      return res.status(400).json({ error: 'OTP has expired. Please request a new one.' });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    user.resetOtp = null;
    user.resetOtpExpires = null;
    await user.save();

    res.json({ message: 'Password reset successfully! You can now log in with your new password.' });
  } catch (error) {
    res.status(500).json({ error: 'Password reset failed: ' + error.message });
  }
};

exports.requestAccount = async (req, res) => {
  try {
    const { name, email, role, rollNo, department, phone, password, message } = req.body;
    if (!name || !email || !department || !password) {
      return res.status(400).json({ error: 'Name, email, department, and password are required' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const targetRole = role === 'teacher' ? 'teacher' : 'student';
    const cleanEmail = String(email).trim().toLowerCase();
    const escapedEmail = cleanEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    const existingUser = await User.findOne({ email: { $regex: new RegExp(`^${escapedEmail}$`, 'i') } });
    if (existingUser) {
      return res.status(400).json({ error: 'An account with this email already exists. Try logging in.' });
    }

    const existingPending = await AccountRequest.findOne({ email: cleanEmail, status: 'Pending' });
    if (existingPending) {
      return res.status(400).json({ error: 'A request for this email is already pending Admin approval.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(String(password), salt);

    const requestDoc = new AccountRequest({
      name: String(name).trim(),
      email: cleanEmail,
      role: targetRole,
      rollNo: targetRole === 'student' ? (rollNo ? String(rollNo).trim() : null) : null,
      department: String(department).trim(),
      phone: phone ? String(phone).trim() : '',
      passwordHash,
      message: message ? String(message).trim() : ''
    });

    await requestDoc.save();
    res.status(201).json({
      message: 'Request sent to Admin! Once approved, you can log in with this email and password.'
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to submit request: ' + error.message });
  }
};
