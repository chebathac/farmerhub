const mongoose = require('mongoose');
const { Schema } = mongoose;

// ── Embedded Sub-schemas ────────────────────────────────────

const MediaSchema = new Schema({
  type:      { type: String, enum: ['image', 'video', 'document'], required: true },
  url:       { type: String, required: true },
  thumbnail: String,          // video poster / doc preview
  alt:       String,          // accessibility
  size:      Number,          // bytes
  mimeType:  String,          // 'image/jpeg', 'video/mp4'
  width:     Number,
  height:    Number,
}, { _id: false });

const ReactionSchema = new Schema({
  userId:    { type: String, required: true }, // Changed from ObjectId to String (uid) for Firebase compatibility
  type: {
    type:    String,
    enum:    ['like', 'helpful', 'insightful', 'celebrate'],
    default: 'like',
  },
  createdAt: { type: Date, default: Date.now },
}, { _id: false });

const CommentSchema = new Schema({
  author: {
    id:       { type: String, required: true }, // Changed from ObjectId to String (uid)
    name:     { type: String, required: true },   // denormalised
    avatar:   String,
    role:     { type: String, enum: ['Farmer', 'Buyer', 'Expert', 'Admin'] },
  },
  content: {
    type:      String,
    required:  [true, 'Comment content is required'],
    maxlength: [1000, 'Comment cannot exceed 1000 characters'],
    trim:      true,
  },
  media:     MediaSchema,             // optional image in comment
  likes:     { type: Number, default: 0 },
  likedBy:   [{ type: String }], // Changed from ObjectId to String (uid)
  isEdited:  { type: Boolean, default: false },
  editedAt:  Date,
  isDeleted: { type: Boolean, default: false }, // soft-delete
  replies: [
    {
      author: {
        id:     { type: String, required: true },
        name:   { type: String, required: true },
        avatar: String,
        role:   { type: String, enum: ['Farmer', 'Buyer', 'Expert', 'Admin'] },
      },
      content:   { type: String, required: true, maxlength: 500, trim: true },
      likes:     { type: Number, default: 0 },
      isDeleted: { type: Boolean, default: false },
      createdAt: { type: Date, default: Date.now },
    },
  ],
}, { timestamps: true });

// ── Main Post Schema ────────────────────────────────────────

const postSchema = new Schema(
  {
    // ── Content ───────────────────────────────────────────────
    content: {
      type:      String,
      required:  [true, 'Post content is required'],
      maxlength: [5000, 'Post cannot exceed 5000 characters'],
      trim:      true,
    },
    title: {
      type:      String,
      maxlength: 150,
      trim:      true,     // optional — for 'Article' type posts
    },

    // ── Post Type ─────────────────────────────────────────────
    type: {
      type:    String,
      enum:    ['Post', 'Question', 'Article', 'Alert', 'MarketUpdate'],
      default: 'Post',
      index:   true,
    },

    // ── Author (ref + cached display fields) ──────────────────
    author: {
      id:       { type: String, required: true, index: true }, // Changed from ObjectId to String (uid)
      name:     { type: String, required: true },
      avatar:   String,
      role:     { type: String, enum: ['Farmer', 'Buyer', 'Expert', 'Admin'] },
      verified: { type: Boolean, default: false },
      location: String,     // 'Punjab, India' — builds trust in community
    },

    // ── Media ─────────────────────────────────────────────────
    media: {
      type:     [MediaSchema],
      validate: {
        validator: v => v.length <= 10,
        message:  'Maximum 10 media items per post',
      },
    },

    // ── Tagging & Discovery ───────────────────────────────────
    tags:     [{ type: String, lowercase: true, trim: true }],
    category: {
      type: String,
      enum: ['Crop Advisory', 'Weather', 'Market Prices', 'Government Schemes',
             'Pest & Disease', 'Irrigation', 'Equipment', 'General'],
      index: true,
    },
    cropTags: [{ type: String, lowercase: true }],  // ['wheat', 'rice', 'cotton']
    location: {
      state:    String,
      district: String,
      pincode:  String,
    },

    // ── Engagement ────────────────────────────────────────────
    reactions:      [ReactionSchema],
    reactionCounts: {
      like:       { type: Number, default: 0 },
      helpful:    { type: Number, default: 0 },
      insightful: { type: Number, default: 0 },
      celebrate:  { type: Number, default: 0 },
    },
    totalReactions:  { type: Number, default: 0, index: true },
    comments:        [CommentSchema],
    commentsCount:   { type: Number, default: 0 },
    shares:          { type: Number, default: 0 },
    views:           { type: Number, default: 0 },
    bookmarkedBy:    [{ type: String }],
    bookmarkCount:   { type: Number, default: 0 },

    // ── Question-specific (type: 'Question') ──────────────────
    isResolved:      { type: Boolean, default: false },
    acceptedAnswer:  { type: String },  // ref to comment _id string

    // ── Status & Moderation ───────────────────────────────────
    status: {
      type:    String,
      enum:    ['Active', 'Hidden', 'Flagged', 'Removed'],
      default: 'Active',
      index:   true,
    },
    isPinned:    { type: Boolean, default: false, index: true },
    isFeatured:  { type: Boolean, default: false },
    isEdited:    { type: Boolean, default: false },
    editedAt:    Date,
    reports: [
      {
        reportedBy: { type: String },
        reason:     { type: String, enum: ['Spam', 'Misleading', 'Abusive', 'Other'] },
        createdAt:  { type: Date, default: Date.now },
        _id:        false,
      },
    ],
    reportCount: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    toJSON:     { virtuals: true },
    toObject:   { virtuals: true },
  }
);

// ── Indexes ─────────────────────────────────────────────────

postSchema.index({ content: 'text', title: 'text', tags: 'text' });
postSchema.index({ status: 1, createdAt: -1 });             // main feed query
postSchema.index({ 'author.id': 1, createdAt: -1 });        // user's posts
postSchema.index({ category: 1, status: 1, createdAt: -1 });
postSchema.index({ cropTags: 1, status: 1 });
postSchema.index({ 'location.state': 1, status: 1 });       // regional feed
postSchema.index({ isPinned: 1, status: 1 });
postSchema.index({ totalReactions: -1, status: 1 });        // trending posts
postSchema.index({ type: 1, isResolved: 1 });               // open questions

// ── Virtuals ─────────────────────────────────────────────────

postSchema.virtual('engagementScore').get(function () {
  // Simple score for ranking: weight reactions + comments + shares
  return (this.totalReactions * 1) + (this.commentsCount * 2) + (this.shares * 3);
});

postSchema.virtual('activeComments').get(function () {
  return this.comments.filter(c => !c.isDeleted);
});

// ── Pre-save Hooks ───────────────────────────────────────────

postSchema.pre('save', function (next) {
  // Keep commentsCount in sync with embedded array
  if (this.isModified('comments')) {
    this.commentsCount = this.comments.filter(c => !c.isDeleted).length;
  }

  // Keep totalReactions in sync
  if (this.isModified('reactionCounts')) {
    this.totalReactions = Object.values(this.reactionCounts)
      .reduce((sum, v) => sum + v, 0);
  }

  // Track edits
  if (!this.isNew && this.isModified('content')) {
    this.isEdited = true;
    this.editedAt = new Date();
  }

  next();
});

// ── Instance Methods ─────────────────────────────────────────

// Toggle reaction — returns updated reactionCounts
postSchema.methods.toggleReaction = function (userId, reactionType = 'like') {
  const userIdStr = userId.toString();
  const existingIndex = this.reactions.findIndex(
    r => r.userId.toString() === userIdStr
  );

  if (existingIndex > -1) {
    const existing = this.reactions[existingIndex];
    this.reactionCounts[existing.type] = Math.max(
      0, this.reactionCounts[existing.type] - 1
    );
    if (existing.type === reactionType) {
      // same reaction → undo (toggle off)
      this.reactions.splice(existingIndex, 1);
    } else {
      // different reaction → switch
      existing.type = reactionType;
      this.reactionCounts[reactionType] += 1;
    }
  } else {
    this.reactions.push({ userId: userIdStr, type: reactionType });
    this.reactionCounts[reactionType] += 1;
  }

  this.totalReactions = Object.values(this.reactionCounts)
    .reduce((sum, v) => sum + v, 0);
  return this.reactionCounts;
};

// Soft-delete a comment
postSchema.methods.softDeleteComment = function (commentId) {
  const comment = this.comments.id(commentId);
  if (!comment) throw new Error('Comment not found');
  comment.isDeleted = true;
  comment.content   = '[deleted]';
  this.commentsCount = this.comments.filter(c => !c.isDeleted).length;
};

// Flag post for moderation
postSchema.methods.report = function (userId, reason) {
  const userIdStr = userId.toString();
  const alreadyReported = this.reports.some(
    r => r.reportedBy.toString() === userIdStr
  );
  if (!alreadyReported) {
    this.reports.push({ reportedBy: userIdStr, reason });
    this.reportCount += 1;
    if (this.reportCount >= 5) this.status = 'Flagged'; // auto-flag threshold
  }
};

// ── Static Methods ────────────────────────────────────────────

postSchema.statics.getFeed = function (filters = {}, page = 1, limit = 20) {
  return this.find({ status: 'Active', ...filters })
    .sort({ isPinned: -1, createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .select('-reactions -reports -bookmarkedBy'); // strip heavy arrays for feed
};

postSchema.statics.getTrending = function (hours = 24) {
  const since = new Date(Date.now() - hours * 60 * 60 * 1000);
  return this.find({ status: 'Active', createdAt: { $gte: since } })
    .sort({ totalReactions: -1, commentsCount: -1 })
    .limit(10)
    .select('title content author type totalReactions commentsCount createdAt');
};

postSchema.statics.getOpenQuestions = function (cropTag) {
  const filter = { type: 'Question', isResolved: false, status: 'Active' };
  if (cropTag) filter.cropTags = cropTag;
  return this.find(filter).sort({ createdAt: -1 });
};

// ── Export ────────────────────────────────────────────────────

module.exports = mongoose.model('Post', postSchema);
