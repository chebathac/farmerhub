/**
 * ==================== RESEND EMAIL CONFIGURATION ====================
 * Email helper functions for FarmerHub using Resend
 * Handles registration, password reset, and order confirmation emails
 */

const dotenv = require('dotenv');
dotenv.config();

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const SENDER_EMAIL = process.env.SENDER_EMAIL || 'noreply@resend.dev';

if (!RESEND_API_KEY) {
  console.warn('⚠️ RESEND_API_KEY not set. Email functions will not work.');
}

// ==================== SEND EMAIL FUNCTION ====================
/**
 * Generic function to send emails via Resend
 * @param {string} to - Recipient email
 * @param {string} subject - Email subject
 * @param {string} html - HTML email content
 * @returns {Promise<object>} - Resend API response
 */
async function sendEmail(to, subject, html) {
  if (!RESEND_API_KEY) {
    throw new Error('RESEND_API_KEY not configured');
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: SENDER_EMAIL,
        to: to,
        subject: subject,
        html: html
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Resend API error: ${error.message}`);
    }

    const data = await response.json();
    console.log(`✅ Email sent to ${to}:`, data.id);
    return data;
  } catch (error) {
    console.error(`❌ Error sending email to ${to}:`, error.message);
    throw error;
  }
}

// ==================== REGISTRATION WELCOME EMAIL ====================
/**
 * Send registration confirmation email
 * @param {string} email - User email
 * @param {string} displayName - User display name
 */
async function sendRegistrationEmail(email, displayName) {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #2ecc71, #27ae60); color: white; padding: 20px; text-align: center; border-radius: 5px; }
        .content { padding: 20px; background: #f9f9f9; margin-top: 20px; border-radius: 5px; }
        .button { background: #2ecc71; color: white; padding: 10px 20px; text-decoration: none; border-radius: 3px; display: inline-block; margin-top: 10px; }
        .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #999; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🌾 Welcome to FarmerHub!</h1>
        </div>
        
        <div class="content">
          <h2>Hello ${displayName}!</h2>
          <p>Thank you for joining FarmerHub, your trusted agricultural marketplace.</p>
          
          <h3>What you can do now:</h3>
          <ul>
            <li>✅ Create your farmer profile</li>
            <li>✅ List your crops for sale</li>
            <li>✅ Connect with buyers and sellers</li>
            <li>✅ Share knowledge in our community</li>
            <li>✅ Get fair prices for your produce</li>
          </ul>
          
          <a href="https://farmer-3a2d1.web.app" class="button">Go to FarmerHub</a>
        </div>
        
        <div class="footer">
          <p>If you didn't create this account, please ignore this email.</p>
          <p>&copy; 2024 FarmerHub. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return sendEmail(email, '🌾 Welcome to FarmerHub - Account Created!', html);
}

// ==================== PASSWORD RESET EMAIL ====================
/**
 * Send password reset email
 * @param {string} email - User email
 * @param {string} resetLink - Password reset link
 */
async function sendPasswordResetEmail(email, resetLink) {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .alert { background: #fff3cd; border: 1px solid #ffc107; padding: 15px; border-radius: 5px; color: #856404; }
        .button { background: #e74c3c; color: white; padding: 12px 20px; text-decoration: none; border-radius: 3px; display: inline-block; margin-top: 15px; }
        .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #999; }
      </style>
    </head>
    <body>
      <div class="container">
        <h2>🔐 Reset Your Password</h2>
        
        <div class="alert">
          <p><strong>This link expires in 1 hour.</strong></p>
        </div>
        
        <p>Click the button below to reset your password:</p>
        <a href="${resetLink}" class="button">Reset Password</a>
        
        <p>Or copy this link:</p>
        <p style="word-break: break-all; background: #eee; padding: 10px; border-radius: 3px;">${resetLink}</p>
        
        <p><strong>Didn't request this?</strong> Ignore this email. Your password remains unchanged.</p>
        
        <div class="footer">
          <p>&copy; 2024 FarmerHub. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return sendEmail(email, '🔐 Reset Your FarmerHub Password', html);
}

// ==================== ORDER CONFIRMATION EMAIL ====================
/**
 * Send order confirmation email
 * @param {string} email - Recipient email
 * @param {string} orderId - Order ID
 * @param {object} orderDetails - Order details
 * @param {string} orderDetails.cropName - Crop name
 * @param {number} orderDetails.quantity - Quantity in kg
 * @param {number} orderDetails.amount - Total amount in ₹
 * @param {string} orderDetails.expectedDelivery - Expected delivery date
 */
async function sendOrderEmail(email, orderId, orderDetails) {
  const { cropName, quantity, amount, expectedDelivery } = orderDetails;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #3498db; color: white; padding: 20px; text-align: center; border-radius: 5px; }
        .order-details { background: #ecf0f1; padding: 15px; margin: 20px 0; border-radius: 5px; }
        .detail-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #bdc3c7; }
        .detail-row:last-child { border-bottom: none; }
        .amount { font-weight: bold; color: #27ae60; font-size: 18px; }
        .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #999; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>✅ Order Confirmed!</h1>
        </div>
        
        <p>Your order has been successfully placed.</p>
        
        <div class="order-details">
          <h3>Order Summary</h3>
          <div class="detail-row">
            <span>Order ID:</span>
            <strong>#${orderId}</strong>
          </div>
          <div class="detail-row">
            <span>Crop:</span>
            <strong>${cropName}</strong>
          </div>
          <div class="detail-row">
            <span>Quantity:</span>
            <strong>${quantity} kg</strong>
          </div>
          <div class="detail-row">
            <span>Total Amount:</span>
            <span class="amount">₹${amount.toFixed(2)}</span>
          </div>
          <div class="detail-row">
            <span>Expected Delivery:</span>
            <strong>${expectedDelivery}</strong>
          </div>
        </div>
        
        <p><strong>Next Steps:</strong></p>
        <ul>
          <li>Track your order in the FarmerHub app</li>
          <li>The farmer will prepare your produce</li>
          <li>You'll receive a delivery notification</li>
        </ul>
        
        <p><strong>Questions?</strong> Visit our support page or chat with us on FarmerHub.</p>
        
        <div class="footer">
          <p>&copy; 2024 FarmerHub. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return sendEmail(email, `✅ Order Confirmed #${orderId}`, html);
}

// ==================== EXPORT FUNCTIONS ====================
module.exports = {
  sendEmail,
  sendRegistrationEmail,
  sendPasswordResetEmail,
  sendOrderEmail
};
