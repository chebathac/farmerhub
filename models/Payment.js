const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
    // Razorpay identifiers
    razorpayOrderId: { type: String, required: true, unique: true },
    razorpayPaymentId: { type: String },
    razorpaySignature: { type: String },

    // Order linkage
    orderId: { type: String },
    userId: { type: String },
    userEmail: { type: String },

    // Payment details
    amount: { type: Number, required: true },   // in paise (₹ * 100)
    amountInRupees: { type: Number },           // in ₹ for easy display
    currency: { type: String, default: 'INR' },
    method: { type: String },                   // card, upi, netbanking, etc.

    // Status: created → paid → failed / refunded
    status: {
        type: String,
        enum: ['created', 'paid', 'failed', 'refunded'],
        default: 'created'
    },

    // Verification
    verified: { type: Boolean, default: false },

    // Refund details (if applicable)
    refundId: { type: String },
    refundAmount: { type: Number },
    refundedAt: { type: Date },

    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Payment', paymentSchema);
