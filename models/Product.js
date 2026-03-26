const mongoose = require('mongoose');
const { Schema } = mongoose;

// ── Embedded sub-schemas ────────────────────────────────────

const ImageSchema = new Schema({
  url:       { type: String, required: true },
  alt:       { type: String, default: '' },
  isPrimary: { type: Boolean, default: false },
}, { _id: false });

const NutritionSchema = new Schema({
  calories:      Number,   // kcal per 100g
  protein:       Number,   // grams
  carbohydrates: Number,
  fat:           Number,
  fiber:         Number,
}, { _id: false });

const HarvestSchema = new Schema({
  harvestedAt:  Date,
  bestBefore:   Date,
  season:       {
    type: String,
    enum: ['Kharif', 'Rabi', 'Zaid', 'Year-Round'],
  },
  batchCode:    String,     // traceability lot/batch number
}, { _id: false });

const DeliverySchema = new Schema({
  type:            { type: String, enum: ['Free', 'Paid', 'Pickup-Only'], default: 'Free' },
  charge:          { type: Number, default: 0 },          // ₹, ignored if Free
  estimatedDays:   { type: Number, default: 3 },
  availableRadius: { type: Number },                      // km; null = nationwide
  coldChain:       { type: Boolean, default: false },     // refrigerated logistics
}, { _id: false });

const CertificationSchema = new Schema({
  name:       { type: String, required: true },           // e.g. 'FSSAI', 'Organic India'
  issuedBy:   String,
  issuedAt:   Date,
  expiresAt:  Date,
  docUrl:     String,                                     // uploaded certificate
}, { _id: false });

const PriceHistorySchema = new Schema({
  price:     { type: Number, required: true },
  changedAt: { type: Date, default: Date.now },
  reason:    String,                                      // 'seasonal', 'promotion', 'cost'
}, { _id: false });

// ── Main Product Schema ─────────────────────────────────────

const productSchema = new Schema(
  {
    // ── Core identity ────────────────────────────────────────
    name: {
      type:     String,
      required: [true, 'Product name is required'],
      trim:     true,
      maxlength: [120, 'Name cannot exceed 120 characters'],
      index:    true,
    },
    slug: {
      type:   String,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
      // auto-generated in pre-save hook below
    },
    description: {
      type:      String,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    shortDescription: {
      type:      String,
      maxlength: 160,
    },

    // ── Categorisation ───────────────────────────────────────
    category: {
      type: Schema.Types.ObjectId,
      ref:  'Category',
      required: [true, 'Category is required'],
      index: true,
    },
    tags: [{ type: String, lowercase: true, trim: true }],  // ['organic', 'pesticide-free']
    cropType: {
      type: String,
      enum: ['Grain', 'Vegetable', 'Fruit', 'Spice', 'Pulse', 'Oilseed', 'Dairy', 'Poultry', 'Other'],
    },

    // ── Media ────────────────────────────────────────────────
    images: {
      type:     [ImageSchema],
      validate: {
        validator: v => v.length <= 8,
        message:  'Maximum 8 images allowed',
      },
    },

    // ── Pricing ──────────────────────────────────────────────
    price: {
      type:     Number,
      required: [true, 'Price is required'],
      min:      [0, 'Price cannot be negative'],
    },
    originalPrice: {
      type: Number,
      min:  [0, 'Original price cannot be negative'],
    },
    discount: {
      type:    Number,
      default: 0,
      min:     0,
      max:     [100, 'Discount cannot exceed 100%'],
    },
    currency: {
      type:    String,
      default: 'INR',
      enum:    ['INR', 'USD'],
    },
    priceHistory: [PriceHistorySchema],   // audit trail of price changes
    bulkPricing: [
      {
        minQty: { type: Number, required: true },
        price:  { type: Number, required: true },
        _id:    false,
      },
    ],

    // ── Inventory ────────────────────────────────────────────
    quantity: {
      type:    Number,
      default: 0,
      min:     [0, 'Quantity cannot be negative'],
      index:   true,
    },
    unit: {
      type:    String,
      default: 'kg',
      enum:    ['kg', 'g', 'quintal', 'ton', 'litre', 'ml', 'dozen', 'piece', 'bundle'],
    },
    minOrderQty:  { type: Number, default: 1 },
    maxOrderQty:  { type: Number },
    stockStatus: {
      type:    String,
      enum:    ['In Stock', 'Low Stock', 'Out of Stock', 'Pre-order'],
      default: 'In Stock',
      index:   true,
    },
    lowStockThreshold: { type: Number, default: 10 },  // triggers Low Stock status

    // ── Agri-specific ────────────────────────────────────────
    harvest:        HarvestSchema,
    nutrition:      NutritionSchema,
    certifications: [CertificationSchema],
    isOrganic:      { type: Boolean, default: false, index: true },
    grade: {
      type: String,
      enum: ['A', 'B', 'C', 'Export Quality', 'Standard'],
    },
    origin: {
      state:    String,                                  // 'Punjab'
      district: String,                                  // 'Ludhiana'
      pincode:  String,
    },

    // ── Logistics ────────────────────────────────────────────
    delivery: DeliverySchema,
    weight:   { type: Number },                          // kg, for shipping calc
    dimensions: {
      length: Number,
      width:  Number,
      height: Number,
      _id:    false,
    },

    // ── Seller (ref + cached display fields) ─────────────────
    seller: {
      id:       { type: String, required: true, index: true }, // Using String (uid)
      name:     { type: String, required: true },         // denormalised for fast reads
      farmName: String,
      avatar:   String,
      rating:   { type: Number, default: 0 },
      verified: { type: Boolean, default: false },
    },

    // ── Ratings & Reviews ────────────────────────────────────
    rating: {
      average:      { type: Number, default: 0, min: 0, max: 5 },
      count:        { type: Number, default: 0 },
      distribution: {
        1: { type: Number, default: 0 },
        2: { type: Number, default: 0 },
        3: { type: Number, default: 0 },
        4: { type: Number, default: 0 },
        5: { type: Number, default: 0 },
      },
    },

    // ── Status & Visibility ──────────────────────────────────
    status: {
      type:    String,
      enum:    ['Draft', 'Pending Approval', 'Active', 'Rejected', 'Archived'],
      default: 'Pending Approval',
      index:   true,
    },
    rejectionReason: String,
    isFeatured:   { type: Boolean, default: false, index: true },
    isPerishable: { type: Boolean, default: false },

    // ── Analytics (lightweight, non-critical) ────────────────
    views:     { type: Number, default: 0 },
    purchases: { type: Number, default: 0 },
    wishlistCount: { type: Number, default: 0 },

    // ── SEO ──────────────────────────────────────────────────
    metaTitle:       { type: String, maxlength: 70 },
    metaDescription: { type: String, maxlength: 160 },
  },
  {
    timestamps: true,      // adds createdAt & updatedAt automatically
    toJSON:     { virtuals: true },
    toObject:   { virtuals: true },
  }
);

// ── Virtuals ────────────────────────────────────────────────

productSchema.virtual('isInStock').get(function () {
  return this.quantity > 0;
});

productSchema.virtual('discountedPrice').get(function () {
  if (!this.discount) return this.price;
  return +(this.price * (1 - this.discount / 100)).toFixed(2);
});

productSchema.virtual('primaryImage').get(function () {
  if (!this.images?.length) return null;
  return this.images.find(img => img.isPrimary) || this.images[0];
});

// ── Indexes ─────────────────────────────────────────────────

// Full-text search across name, description, tags
productSchema.index({ name: 'text', description: 'text', tags: 'text' });

// Common marketplace query pattern
productSchema.index({ status: 1, category: 1, price: 1 });
productSchema.index({ 'seller.id': 1, status: 1 });
productSchema.index({ isOrganic: 1, status: 1 });
productSchema.index({ isFeatured: 1, status: 1 });
productSchema.index({ 'harvest.bestBefore': 1 });

// ── Pre-save Hooks ───────────────────────────────────────────

productSchema.pre('save', function (next) {
  // Auto-generate slug from name
  if (this.isModified('name') || !this.slug) {
    const randomSuffix = Math.random().toString(36).slice(-5);
    this.slug = this.name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      + '-' + randomSuffix;
  }

  // Traceability ID (Batch Code) Generation
  if (!this.harvest?.batchCode) {
    if (!this.harvest) this.harvest = {};
    const year = new Date().getFullYear().toString().slice(-2);
    const categoryCode = (this.category?.toString() || 'GEN').slice(-3).toUpperCase();
    const randomId = Math.random().toString(36).slice(-4).toUpperCase();
    this.harvest.batchCode = `FH-${categoryCode}-${year}-${randomId}`;
  }

  // SKU Generation
  if (!this.sku) {
    const namePrefix = this.name.slice(0, 3).toUpperCase();
    const sellerPrefix = this.seller?.id?.slice(-4).toUpperCase() || 'SYS';
    this.sku = `SKU-${namePrefix}-${sellerPrefix}-${Date.now().toString().slice(-4)}`;
  }

  // Auto stock status based on quantity
  if (this.isModified('quantity')) {
    if (this.quantity <= 0)                      this.stockStatus = 'Out of Stock';
    else if (this.quantity <= this.lowStockThreshold) this.stockStatus = 'Low Stock';
    else                                          this.stockStatus = 'In Stock';
  }

  // Track price changes
  if (this.isModified('price') && !this.isNew) {
    // Only push if priceHistory exists (some old records might not have it)
    if (!this.priceHistory) this.priceHistory = [];
    this.priceHistory.push({ price: this.price });
  }

  next();
});

// ── Instance Methods ─────────────────────────────────────────

productSchema.methods.isExpired = function () {
  return this.harvest?.bestBefore
    ? new Date() > this.harvest.bestBefore
    : false;
};

productSchema.methods.getBulkPrice = function (qty) {
  if (!this.bulkPricing?.length) return this.price;
  const tier = [...this.bulkPricing]
    .sort((a, b) => b.minQty - a.minQty)
    .find(t => qty >= t.minQty);
  return tier ? tier.price : this.price;
};

// ── Static Methods ───────────────────────────────────────────

productSchema.statics.findActive = function (filter = {}) {
  return this.find({ status: 'Active', ...filter });
};

productSchema.statics.findBySeller = function (sellerId) {
  return this.find({ 'seller.id': sellerId }).sort({ createdAt: -1 });
};

productSchema.statics.search = function (query, filters = {}) {
  return this.find({
    $text: { $search: query },
    status: 'Active',
    ...filters,
  }, { score: { $meta: 'textScore' } })
    .sort({ score: { $meta: 'textScore' } });
};

// ── Export ───────────────────────────────────────────────────

module.exports = mongoose.model('Product', productSchema);
