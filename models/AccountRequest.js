const mongoose = require('mongoose');

const AccountRequestSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  role: { type: String, enum: ['student', 'teacher'], default: 'student', required: true },
  rollNo: { type: String, default: null, trim: true },
  department: { type: String, required: true, trim: true },
  phone: { type: String, default: '', trim: true },
  passwordHash: { type: String, required: true },
  message: { type: String, default: '', trim: true },
  status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending', index: true },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  reviewedAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('AccountRequest', AccountRequestSchema);
