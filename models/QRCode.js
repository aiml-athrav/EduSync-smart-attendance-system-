const mongoose = require('mongoose');

const QRCodeSchema = new mongoose.Schema({
  classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
  code: { type: String, required: true, unique: true },
  pin: { type: String, required: true },
  generatedAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true },
  usedCount: { type: Number, default: 0 },
  status: { type: String, enum: ['active', 'expired', 'used'], default: 'active' },
  attendanceStatus: { type: String, enum: ['present', 'late'], default: 'present' },
  location: {
    latitude: { type: Number },
    longitude: { type: Number },
    radius: { type: Number, default: 100 }
  },
  geoRequired: { type: Boolean, default: false }
});

module.exports = mongoose.model('QRCode', QRCodeSchema);
