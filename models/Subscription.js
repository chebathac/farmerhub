const mongoose = require('mongoose');
const { Schema } = mongoose;

const subscriptionSchema = new Schema({
    userId: { type: String, required: true, index: true }, // Firebase UID or MongoID
    plan: {
        id: { type: String, enum: ['free', 'basic', 'pro', 'enterprise'], default: 'free' },
        name: { type: String, default: 'Harvest Basic' },
        price: { type: Number, default: 0 },
        currency: { type: String, default: 'INR' },
        interval: { type: String, enum: ['monthly', 'yearly', 'lifetime'], default: 'monthly' }
    },
    status: {
        type: String,
        enum: ['active', 'past_due', 'canceled', 'incomplete', 'trialing'],
        default: 'active'
    },
    billing: {
        nextBillingDate: Date,
        lastPaymentDate: Date,
        customerId: String, // Razorpay/Stripe Customer ID
        subscriptionId: String  // Razorpay/Stripe Subscription ID
    },
    features: {
        maxProducts: { type: Number, default: 5 },
        prioritySupport: { type: Boolean, default: false },
        commissionRate: { type: Number, default: 0.10 }, // 10% for free
        canCreatePost: { type: Boolean, default: true }
    },
    activatedAt: { type: Date, default: Date.now },
    expiresAt: Date,
}, { timestamps: true });

module.exports = mongoose.model('Subscription', subscriptionSchema);
