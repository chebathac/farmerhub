const nodemailer = require('nodemailer');
const dotenv = require('dotenv');

dotenv.config();

/**
 * ==================== SMTP CONFIGURATION ====================
 * This module provides helper functions to send emails using
 * your own SMTP server (Gmail, Outlook, Private Host, etc.)
 */

// Create the transporter using your SMTP settings from .env
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_PORT === '465', // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

/**
 * Send a simple email
 * @param {string} to - Recipient email
 * @param {string} subject - Email subject
 * @param {string} htmlBody - HTML content of the email
 * @returns {Promise<object>} - Send summary
 */
async function sendEmail(to, subject, htmlBody) {
  try {
    const info = await transporter.sendMail({
      from: `"FarmerHub Support" <${process.env.SMTP_USER}>`,
      to: to,
      subject: subject,
      html: htmlBody
    });

    console.log('✅ Email sent via SMTP:', info.messageId);
    return { success: true, id: info.messageId };
  } catch (error) {
    console.error('❌ SMTP Email error:', error);
    throw error;
  }
}

/**
 * Send welcome/registration email
 * @param {string} email - Recipient email
 * @param {string} displayName - User display name
 * @returns {Promise<object>}
 */
async function sendRegistrationEmail(email, displayName) {
  const subject = 'Welcome to FarmerHub! 🌾';
  const htmlBody = `
    <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 12px;">
      <h1 style="color: #2e7d32; text-align: center;">Welcome, ${displayName}!</h1>
      <p style="font-size: 16px; line-height: 1.6;">
        We are thrilled to have you join <strong>FarmerHub</strong>, India's smartest agricultural marketplace.
      </p>
      <div style="background: #f1f8e9; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <h3 style="margin-top: 0;">What you can do now:</h3>
        <ul>
          <li><strong>Buy:</strong> Access fresh seeds and fertilizers.</li>
          <li><strong>Sell:</strong> List your harvests directly to buyers.</li>
          <li><strong>Learn:</strong> Get real-time crop advice and weather info.</li>
        </ul>
      </div>
      <p style="text-align: center; margin-top: 30px;">
        <a href="https://farmsite.web.app" style="background: #2e7d32; color: white; padding: 12px 25px; text-decoration: none; border-radius: 30px; font-weight: bold;">Go to Marketplace</a>
      </p>
    </div>
  `;
  return await sendEmail(email, subject, htmlBody);
}

/**
 * Send order confirmation email
 * @param {string} email - Recipient email
 * @param {string} orderId - Unique order ID
 * @param {object} orderDetails - Order summary data
 * @returns {Promise<object>}
 */
async function sendOrderEmail(email, orderId, orderDetails) {
  const subject = `Order Confirmed: #${orderId} 📦`;
  const { cropName, quantity, amount, expectedDelivery } = orderDetails;

  const htmlBody = `
    <div style="font-family: sans-serif; color: #333; max-width: 600px; margin: auto; padding: 20px;">
      <h2 style="color: #2e7d32;">Thank you for your order!</h2>
      <p>Your order <strong>#${orderId}</strong> is being processed.</p>
      
      <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
        <tr>
          <td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>Product</strong></td>
          <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">${cropName}</td>
        </tr>
        <tr>
          <td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>Quantity</strong></td>
          <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">${quantity} kg/units</td>
        </tr>
        <tr>
          <td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>Amount Paid</strong></td>
          <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right; color: #2e7d32; font-weight: bold;">₹${amount}</td>
        </tr>
      </table>

      <div style="background: #e3f2fd; padding: 15px; border-radius: 8px;">
        <p style="margin: 0; font-size: 14px;">📅 <strong>Expected Delivery:</strong> ${expectedDelivery}</p>
      </div>

      <p style="font-size: 12px; color: #666; margin-top: 30px; text-align: center;">
        Need help? Contact our support via the <strong>FarmerHub App</strong>.
      </p>
    </div>
  `;
  return await sendEmail(email, subject, htmlBody);
}

/**
 * Send password reset email
 * @param {string} email - Recipient email
 * @param {string} resetLink - Unique reset link
 * @returns {Promise<object>}
 */
async function sendPasswordResetEmail(email, resetLink) {
  const subject = 'Reset Your FarmerHub Password 🔐';
  const htmlBody = `
    <div style="font-family: sans-serif; text-align: center; padding: 30px;">
      <h1>Password Reset</h1>
      <p>Click the button below to reset your password. This link will expire in 1 hour.</p>
      <a href="${resetLink}" style="display:inline-block; background: #d32f2f; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0;">Reset Password</a>
      <p style="font-size: 12px; color: #999;">If you didn't request this, you can safely ignore this email.</p>
    </div>
  `;
  return await sendEmail(email, subject, htmlBody);
}

module.exports = {
  sendEmail,
  sendRegistrationEmail,
  sendOrderEmail,
  sendPasswordResetEmail,
  transporter // Useful for direct access or testing
};
