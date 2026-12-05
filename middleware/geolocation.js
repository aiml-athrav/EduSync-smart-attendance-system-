const CollegeConfig = require('../models/CollegeConfig');
const QRCodeModel = require('../models/QRCode');

// Calculate distance between two coordinates in meters (Haversine formula)
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371000; // Radius of the Earth in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const checkGeolocation = async (req, res, next) => {
  try {
    const config = await CollegeConfig.findOne();
    const { qrCode, pin, latitude, longitude } = req.body;

    // 1. Prefer the teacher's live location captured on this QR/PIN session
    let targetLocation = null;
    let targetLabel = 'college';

    let qrRecord = null;
    if (qrCode) {
      qrRecord = await QRCodeModel.findOne({ code: String(qrCode).trim() });
    } else if (pin) {
      qrRecord = await QRCodeModel.findOne({
        pin: String(pin).trim(),
        status: { $ne: 'expired' },
        expiresAt: { $gt: new Date() }
      }).sort({ generatedAt: -1 });
    }

    if (
      qrRecord &&
      qrRecord.geoRequired &&
      qrRecord.location &&
      Number.isFinite(qrRecord.location.latitude) &&
      Number.isFinite(qrRecord.location.longitude)
    ) {
      targetLocation = {
        latitude: qrRecord.location.latitude,
        longitude: qrRecord.location.longitude,
        radius: qrRecord.location.radius || (config && config.location && config.location.radius) || 100
      };
      targetLabel = 'teacher/class';
    }

    // 2. Fallback to institution CollegeConfig if QR didn't lock a teacher location
    if (!targetLocation) {
      if (!config || !config.geoLocationRequired) {
        return next();
      }
      targetLocation = config.location;
    }

    const studentLat = Number(latitude);
    const studentLon = Number(longitude);
    if (
      latitude === undefined ||
      longitude === undefined ||
      !Number.isFinite(studentLat) ||
      !Number.isFinite(studentLon)
    ) {
      return res.status(400).json({
        error: `Live location permission is required to verify you are near the ${targetLabel}.`
      });
    }

    const distance = calculateDistance(
      studentLat,
      studentLon,
      targetLocation.latitude,
      targetLocation.longitude
    );

    if (distance > targetLocation.radius) {
      return res.status(403).json({
        error: `Out of ${targetLabel} range. Distance: ${Math.round(distance)}m. Allowed radius: ${targetLocation.radius}m.`
      });
    }

    next();
  } catch (error) {
    return res.status(500).json({ error: 'Geolocation check failed: ' + error.message });
  }
};

module.exports = checkGeolocation;
