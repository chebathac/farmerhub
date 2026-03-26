const mongoose = require('mongoose');
const { Schema } = mongoose;

const userSchema = new Schema(
  {
    // ── Authentication & Identity ─────────────────────────────
    uid: {
      type:     String,
      required: [true, 'UID is required'],
      unique:   true,
      index:    true,
    },
    email: {
      type:     String,
      required: [true, 'Email is required'],
      lowercase: true,
      trim:     true,
    },
    displayName: {
      type: String,
      trim: true,
    },
    username: {
      type:   String,
      unique: true,
      sparse: true, // Only if set
      trim:   true,
    },
    avatar:   { type: String, default: '👨‍🌾' },
    role: {
      type:    String,
      enum:    ['Farmer', 'Buyer', 'Expert', 'Admin'],
      default: 'Buyer',
      index:   true,
    },
    verified: { type: Boolean, default: false },

    // ── Profile Details ───────────────────────────────────────
    phone:   String,
    about:   { type: String, maxlength: 500 },
    location: {
      address:  String,
      city:     String,
      state:    String,
      pincode:  String,
      coordinates: {
        lat: Number,
        lng: Number,
      },
    },

    // ── Role-Specific Fields ──────────────────────────────────
    // For Farmers
    farmInfo: {
      farmName:        String,
      farmSize:        Number,      // acres
      experienceYears: Number,
      majorCrops:      [String],     // ['Rice', 'Wheat']
      farmingType:     {
        type: String,
        enum: ['Organic', 'Natural', 'Conventional', 'Hydroponic', 'Other'],
      },
    },

    // ── Engagement & Social ───────────────────────────────────
    engagement: {
      postsCount:    { type: Number, default: 0 },
      followersCount: { type: Number, default: 0 },
      followingCount: { type: Number, default: 0 },
      rating:         { type: Number, default: 0 },
    },

    // ── System ────────────────────────────────────────────────
    status: {
      type:    String,
      enum:    ['Active', 'Suspended', 'Pending Approval'],
      default: 'Active',
    },
    metadata: {
      lastLogin:   Date,
      joinedVia:   { type: String, enum: ['Email', 'Google', 'Phone'], default: 'Email' },
      isProfileComplete: { type: Boolean, default: false },
    },
  },
  {
    timestamps: true,
    toJSON:     { virtuals: true },
    toObject:   { virtuals: true },
  }
);

// ── Virtuals ─────────────────────────────────────────────────

userSchema.virtual('isFarmer').get(function () {
  return this.role === 'Farmer';
});

// ── Export ────────────────────────────────────────────────────

module.exports = mongoose.model('User', userSchema);
