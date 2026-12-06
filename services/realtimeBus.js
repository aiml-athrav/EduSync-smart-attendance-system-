const EventEmitter = require('events');

const attendanceBus = new EventEmitter();
attendanceBus.setMaxListeners(200);

/**
 * Emits a real-time attendance update event to all connected SSE clients.
 * @param {Object} payload
 */
function emitAttendanceUpdate(payload) {
  attendanceBus.emit('attendance', {
    ...payload,
    timestamp: Date.now()
  });
}

module.exports = {
  attendanceBus,
  emitAttendanceUpdate
};
