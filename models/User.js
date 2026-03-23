const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    uid: { type: String, required: true, unique: true },
    email: { type: String, required: true },
    displayName: String,
    userType: { type: String, enum: ['farmer', 'buyer', 'admin'], default: 'buyer' },
    phone: String,
    address: String,
    metadata: {
        createdAt: { type: Date, default: Date.now },
        lastLogin: Date
    }
});

module.exports = mongoose.model('User', userSchema);
