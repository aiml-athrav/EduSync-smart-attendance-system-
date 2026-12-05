const nodemailer = require('nodemailer');

let cachedTransporter = null;

/**
 * Checks whether SMTP email credentials are configured in environment variables.
 * @returns {boolean}
 */
function isEmailConfigured() {
  return Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASS);
}

/**
 * Lazily creates and returns a Nodemailer transporter for Gmail / custom SMTP.
 * @returns {import('nodemailer').Transporter | null}
 */
function getTransporter() {
  if (!isEmailConfigured()) {
    return null;
  }
  if (cachedTransporter) {
    return cachedTransporter;
  }

  const host = process.env.EMAIL_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.EMAIL_PORT || '587', 10);
  const secure = port === 465;

  cachedTransporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user: process.env.EMAIL_USER.trim(),
      pass: process.env.EMAIL_PASS.trim()
    }
  });

  return cachedTransporter;
}

/**
 * Resets cached transporter (useful if env vars are updated or for testing).
 */
function resetTransporter() {
  cachedTransporter = null;
}

/**
 * Sends an email using configured SMTP credentials.
 * Fails gracefully when SMTP is not yet configured.
 * @param {Object} options
 * @param {string} options.to
 * @param {string} options.subject
 * @param {string} [options.text]
 * @param {string} [options.html]
 * @returns {Promise<{sent: boolean, skipped?: boolean, messageId?: string, error?: string}>}
 */
async function sendEmail({ to, subject, text, html }) {
  if (!to || !subject) {
    return { sent: false, error: 'Recipient and subject are required' };
  }

  const transporter = getTransporter();
  if (!transporter) {
    console.warn(`[Email] Skipped sending "${subject}" to ${to}: EMAIL_USER / EMAIL_PASS not configured in .env`);
    return { sent: false, skipped: true, error: 'Email SMTP credentials (EMAIL_USER / EMAIL_PASS) are not configured in .env' };
  }

  const fromName = process.env.EMAIL_FROM || 'EduSync Attendance System';
  const fromAddress = `${fromName} <${process.env.EMAIL_USER.trim()}>`;

  const info = await transporter.sendMail({
    from: fromAddress,
    to,
    subject,
    text,
    html
  });

  return { sent: true, messageId: info.messageId };
}

/**
 * Sends an HTML-formatted OTP email for password reset or verification.
 */
async function sendOtpEmail({ to, name, otp, purpose = 'Password Reset' }) {
  const safeName = name || 'User';
  const subject = `EduSync ${purpose} OTP: ${otp}`;
  const text = `Hello ${safeName},\n\nYour EduSync ${purpose} OTP is: ${otp}\nThis code is valid for 10 minutes.\n\nIf you did not request this, please ignore this email.`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
      <h2 style="color: #0f766e; margin-top: 0;">EduSync Attendance System</h2>
      <p>Hello <strong>${safeName}</strong>,</p>
      <p>Use the following One-Time Password (OTP) for <strong>${purpose}</strong>:</p>
      <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; text-align: center; padding: 14px; background: #f0fdfa; color: #0f766e; border-radius: 8px; margin: 18px 0;">
        ${otp}
      </div>
      <p style="color: #64748b; font-size: 13px;">This OTP expires in <strong>10 minutes</strong>. Do not share it with anyone.</p>
    </div>
  `;
  return sendEmail({ to, subject, text, html });
}

/**
 * Sends an attendance confirmation receipt email to the student.
 */
async function sendAttendanceConfirmationEmail({ to, name, subjectName, className, markedBy, markedTime }) {
  const timeStr = new Date(markedTime || Date.now()).toLocaleString();
  const subject = `Attendance Confirmed: ${subjectName}`;
  const text = `Hi ${name},\n\nYour attendance for ${subjectName} (${className}) has been marked PRESENT via ${markedBy.toUpperCase()} at ${timeStr}.\n\n- EduSync Attendance System`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
      <h2 style="color: #0f766e; margin-top: 0;">Attendance Confirmed ✅</h2>
      <p>Hi <strong>${name}</strong>,</p>
      <p>Your attendance has been recorded successfully:</p>
      <ul style="line-height: 1.8; color: #334155;">
        <li><strong>Subject:</strong> ${subjectName}</li>
        <li><strong>Class:</strong> ${className}</li>
        <li><strong>Method:</strong> ${String(markedBy || 'qr').toUpperCase()}</li>
        <li><strong>Time:</strong> ${timeStr}</li>
      </ul>
      <p style="color: #64748b; font-size: 12px;">EduSync Automated Attendance System</p>
    </div>
  `;
  return sendEmail({ to, subject, text, html });
}

/**
 * Sends a low-attendance / high-risk warning email to the student.
 */
async function sendLowAttendanceAlertEmail({ to, name, attendancePct, riskLevel }) {
  const subject = `⚠️ Attendance Alert (${attendancePct}%) - ${riskLevel} RISK`;
  const text = `Dear ${name},\n\nYour current attendance is ${attendancePct}%, which is below the 75% threshold. Status: ${riskLevel} RISK.\nPlease attend upcoming classes regularly.\n\n- EduSync Academic Office`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 540px; margin: auto; padding: 24px; border: 1px solid #fecaca; border-radius: 12px; background: #fffafb;">
      <h2 style="color: #b91c1c; margin-top: 0;">⚠️ Attendance Shortage Notice</h2>
      <p>Dear <strong>${name}</strong>,</p>
      <p>A review of your attendance indicates your current attendance rate is <strong>${attendancePct}%</strong>, which is below the mandatory 75% requirement.</p>
      <p>Current Academic Risk Status: <strong style="color: #b91c1c;">${riskLevel} RISK</strong></p>
      <p>Please attend all remaining lectures regularly and meet with your assigned mentor to recover your attendance.</p>
      <p style="color: #64748b; font-size: 12px;">Office of the Academic Administrator • EduSync</p>
    </div>
  `;
  return sendEmail({ to, subject, text, html });
}

/**
 * Sends welcome credentials email when an Admin creates a new account.
 */
async function sendWelcomeEmail({ to, name, role, password }) {
  const subject = `Welcome to EduSync (${role.toUpperCase()} Account Created)`;
  const text = `Hello ${name},\n\nYour EduSync ${role} account has been created.\nLogin Email: ${to}\nTemporary Password: ${password}\n\nPlease log in and change/verify your account.`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
      <h2 style="color: #0f766e; margin-top: 0;">Welcome to EduSync 🎓</h2>
      <p>Hello <strong>${name}</strong>,</p>
      <p>Your <strong>${role}</strong> account is ready:</p>
      <ul style="line-height: 1.8; color: #334155;">
        <li><strong>Email:</strong> ${to}</li>
        <li><strong>Temporary Password:</strong> <code>${password}</code></li>
      </ul>
      <p style="color: #64748b; font-size: 12px;">EduSync Attendance System</p>
    </div>
  `;
  return sendEmail({ to, subject, text, html });
}

module.exports = {
  isEmailConfigured,
  getTransporter,
  resetTransporter,
  sendEmail,
  sendOtpEmail,
  sendAttendanceConfirmationEmail,
  sendLowAttendanceAlertEmail,
  sendWelcomeEmail
};
