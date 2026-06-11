import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import logger from '../utils/logger.js';

// ── Create transporter once at module load ────────────────────────────────────
const transporter = nodemailer.createTransport({
  host: env.smtp.host,
  port: env.smtp.port,
  secure: env.smtp.port === 465, // true for port 465, false for 587
  auth: {
    user: env.smtp.user,
    pass: env.smtp.pass,
  },
});

// Verify SMTP connection on startup (non-fatal — just logs)
transporter.verify((error) => {
  if (error) {
    logger.warn(`SMTP connection failed: ${error.message}`);
  } else {
    logger.info('SMTP transporter ready');
  }
});

// ── Shared send helper ────────────────────────────────────────────────────────
const sendMail = async ({ to, subject, html }) => {
  const mailOptions = {
    from: env.smtp.from,
    to,
    subject,
    html,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    logger.info(`Email sent to ${to} — MessageId: ${info.messageId}`);
    return info;
  } catch (error) {
    logger.error(`Failed to send email to ${to}: ${error.message}`);
    throw error; // let AuthService decide whether to surface this to the user
  }
};

// ── Email templates ───────────────────────────────────────────────────────────

const EmailService = {
  async sendVerificationEmail(user, token) {
    const verifyUrl = `${env.clientUrl}/verify-email?token=${token}`;

    await sendMail({
      to: user.email,
      subject: 'Verify your Clarix AI account',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #4F46E5;">Welcome to Clarix AI, ${user.name}!</h2>
          <p>Thanks for signing up. Please verify your email address to activate your account.</p>
          
            href="${verifyUrl}"
            style="
              display: inline-block;
              padding: 12px 28px;
              background-color: #4F46E5;
              color: white;
              text-decoration: none;
              border-radius: 6px;
              font-weight: bold;
              margin: 16px 0;
            "
          >
            Verify Email Address
          </a>
          <p style="color: #6B7280; font-size: 14px;">
            This link expires in 24 hours. If you did not create this account, you can safely ignore this email.
          </p>
          <p style="color: #6B7280; font-size: 12px;">
            Or copy this link: ${verifyUrl}
          </p>
        </div>
      `,
    });
  },

  async sendPasswordResetEmail(user, token) {
    const resetUrl = `${env.clientUrl}/reset-password?token=${token}`;

    await sendMail({
      to: user.email,
      subject: 'Reset your Clarix AI password',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #4F46E5;">Password Reset Request</h2>
          <p>Hi ${user.name},</p>
          <p>We received a request to reset your password. Click the button below to set a new one.</p>
          
            href="${resetUrl}"
            style="
              display: inline-block;
              padding: 12px 28px;
              background-color: #4F46E5;
              color: white;
              text-decoration: none;
              border-radius: 6px;
              font-weight: bold;
              margin: 16px 0;
            "
          >
            Reset Password
          </a>
          <p style="color: #6B7280; font-size: 14px;">
            This link expires in <strong>1 hour</strong>. If you did not request a password reset, please ignore this email.
          </p>
          <p style="color: #6B7280; font-size: 12px;">
            Or copy this link: ${resetUrl}
          </p>
        </div>
      `,
    });
  },
};

export default EmailService;