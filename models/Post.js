const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
    content: { type: String, required: true },
    author: { type: String, required: true },
    authorId: String,
    time: { type: Date, default: Date.now },
    likes: { type: Number, default: 0 },
    commentsCount: { type: Number, default: 0 },
    media: {
        type: { type: String, enum: ['image', 'video'] },
        src: String
    },
    comments: [{
        author: String,
        content: String,
        time: { type: Date, default: Date.now }
    }]
});

module.exports = mongoose.model('Post', postSchema);
