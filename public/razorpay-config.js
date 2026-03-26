/**
 * ==================== RAZORPAY PAYMENT CONFIGURATION ====================
 * Payment gateway integration for FarmerHub
 * Handles order payments, refunds, and subscription charges
 */

const Razorpay = require('razorpay');
const dotenv = require('dotenv');
dotenv.config();

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID;
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;

if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
  console.warn('⚠️ Razorpay credentials not configured. Payment features will be disabled.');
}

// Initialize Razorpay instance
let razorpay = null;
if (RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET) {
  razorpay = new Razorpay({
    key_id: RAZORPAY_KEY_ID,
    key_secret: RAZORPAY_KEY_SECRET
  });
  console.log('✅ Razorpay initialized successfully');
}

// ==================== CREATE ORDER ====================
/**
 * Create a Razorpay order for payment
 * @param {number} amount - Amount in paise (₹100 = 10000 paise)
 * @param {string} currency - Currency code (default: INR)
 * @param {object} options - Additional options (receipt, notes, etc)
 * @returns {Promise<object>} - Razorpay order object
 */
async function createOrder(amount, currency = 'INR', options = {}) {
  if (!razorpay) {
    throw new Error('Razorpay not configured');
  }

  try {
    const orderData = {
      amount: amount, // in paise
      currency: currency,
      receipt: options.receipt || `order_${Date.now()}`,
      ...options
    };

    const order = await razorpay.orders.create(orderData);
    console.log('✅ Order created:', order.id);
    return order;
  } catch (error) {
    console.error('❌ Error creating order:', error.message);
    throw error;
  }
}

// ==================== VERIFY PAYMENT SIGNATURE ====================
/**
 * Verify payment signature to confirm payment was made by Razorpay
 * @param {string} orderId - Razorpay order ID
 * @param {string} paymentId - Razorpay payment ID
 * @param {string} signature - Payment signature from Razorpay
 * @returns {boolean} - True if signature is valid
 */
function verifyPaymentSignature(orderId, paymentId, signature) {
  if (!RAZORPAY_KEY_SECRET) {
    throw new Error('Razorpay key secret not configured');
  }

  try {
    const crypto = require('crypto');
    const body = orderId + '|' + paymentId;
    const expectedSignature = crypto
      .createHmac('sha256', RAZORPAY_KEY_SECRET)
      .update(body)
      .digest('hex');

    const isValid = expectedSignature === signature;
    if (isValid) {
      console.log('✅ Payment signature verified');
    } else {
      console.warn('⚠️ Payment signature verification failed');
    }
    return isValid;
  } catch (error) {
    console.error('❌ Error verifying signature:', error.message);
    throw error;
  }
}

// ==================== FETCH PAYMENT DETAILS ====================
/**
 * Get payment details from Razorpay
 * @param {string} paymentId - Razorpay payment ID
 * @returns {Promise<object>} - Payment details object
 */
async function getPaymentDetails(paymentId) {
  if (!razorpay) {
    throw new Error('Razorpay not configured');
  }

  try {
    const payment = await razorpay.payments.fetch(paymentId);
    console.log('✅ Payment details fetched:', paymentId);
    return payment;
  } catch (error) {
    console.error('❌ Error fetching payment:', error.message);
    throw error;
  }
}

// ==================== FETCH ORDER DETAILS ====================
/**
 * Get order details from Razorpay
 * @param {string} orderId - Razorpay order ID
 * @returns {Promise<object>} - Order details object
 */
async function getOrderDetails(orderId) {
  if (!razorpay) {
    throw new Error('Razorpay not configured');
  }

  try {
    const order = await razorpay.orders.fetch(orderId);
    console.log('✅ Order details fetched:', orderId);
    return order;
  } catch (error) {
    console.error('❌ Error fetching order:', error.message);
    throw error;
  }
}

// ==================== REFUND PAYMENT ====================
/**
 * Refund a payment partially or fully
 * @param {string} paymentId - Razorpay payment ID
 * @param {number} amount - Amount to refund in paise (optional, full refund if not provided)
 * @returns {Promise<object>} - Refund details object
 */
async function refundPayment(paymentId, amount = null) {
  if (!razorpay) {
    throw new Error('Razorpay not configured');
  }

  try {
    const refundData = {
      payment_id: paymentId
    };

    if (amount) {
      refundData.amount = amount; // in paise
    }

    const refund = await razorpay.payments.refund(paymentId, refundData);
    console.log('✅ Refund processed:', refund.id);
    return refund;
  } catch (error) {
    console.error('❌ Error processing refund:', error.message);
    throw error;
  }
}

// ==================== CREATE CUSTOMER ====================
/**
 * Create a Razorpay customer for recurring payments
 * @param {string} email - Customer email
 * @param {string} contact - Customer phone number
 * @param {string} gstin - GST ID (optional)
 * @returns {Promise<object>} - Customer object
 */
async function createCustomer(email, contact, gstin = null) {
  if (!razorpay) {
    throw new Error('Razorpay not configured');
  }

  try {
    const customerData = {
      email: email,
      contact: contact
    };

    if (gstin) {
      customerData.gstin = gstin;
    }

    const customer = await razorpay.customers.create(customerData);
    console.log('✅ Customer created:', customer.id);
    return customer;
  } catch (error) {
    console.error('❌ Error creating customer:', error.message);
    throw error;
  }
}

// ==================== FETCH CUSTOMER ====================
/**
 * Get customer details
 * @param {string} customerId - Razorpay customer ID
 * @returns {Promise<object>} - Customer details
 */
async function getCustomerDetails(customerId) {
  if (!razorpay) {
    throw new Error('Razorpay not configured');
  }

  try {
    const customer = await razorpay.customers.fetch(customerId);
    console.log('✅ Customer details fetched:', customerId);
    return customer;
  } catch (error) {
    console.error('❌ Error fetching customer:', error.message);
    throw error;
  }
}

// ==================== EXPORT FUNCTIONS ====================
module.exports = {
  createOrder,
  verifyPaymentSignature,
  getPaymentDetails,
  getOrderDetails,
  refundPayment,
  createCustomer,
  getCustomerDetails,
  razorpay // Export Razorpay instance for advanced usage
};
