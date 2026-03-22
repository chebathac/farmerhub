const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
    orderId: { type: String, required: true, unique: true },
    userId: String,
    firstName: String,
    lastName: String,
    phone: String,
    email: String,
    address: String,
    city: String,
    pincode: String,
    state: String,
    country: String,
    deliveryMethod: String,
    paymentMethod: String,
    items: [{
        name: String,
        price: Number,
        quantity: Number,
        image: String
    }],
    subtotal: Number,
    deliveryCharge: Number,
    tax: Number,
    total: Number,
    status: { type: String, default: 'Processing' },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Order', orderSchema);
