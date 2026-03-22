const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    name: { type: String, required: true },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true },
    unit: { type: String, default: 'kg' },
    description: String,
    location: String,
    category: { type: String, default: 'Crops' },
    rating: { type: Number, default: 0 },
    reviews: { type: Number, default: 0 },
    image: String,
    seller: String,
    sellerId: String,
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Product', productSchema);
