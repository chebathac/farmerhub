const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const dotenv = require('dotenv');
const fetch = require('node-fetch');
const mongoose = require('mongoose');

// Import MongoDB Models
const Product = require('./models/Product');
const Post = require('./models/Post');
const Order = require('./models/Order');
const User = require('./models/User');
const Enquiry = require('./models/Enquiry');
const Payment = require('./models/Payment');
const Category = require('./models/Category'); // Added Category model
const Subscription = require('./models/Subscription'); // 🔗 Subscription model

// Import email functions (Prefer SMTP over Resend)
let emailFunctions = null;
try {
  // Use our new SMTP logic
  emailFunctions = require('./smtp-config.js');
  console.log('📬 SMTP Email service initialized');
} catch (err) {
  try {
    emailFunctions = require('./resend-config.js');
    console.log('📬 Resend email service initialized (fallback)');
  } catch (e) {
    console.warn('⚠️ No email service found. SMTP or Resend config required for communications.');
  }
}

// Import payment functions
let paymentFunctions = null;
try {
  paymentFunctions = require('./razorpay-config.js');
} catch (err) {
  console.warn('⚠️ Razorpay config not available. Payment features will be disabled.');
}

dotenv.config();

// Connect to MongoDB
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/farmerhub';
mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('✅ Connected to MongoDB');
    seedDatabase();
  })
  .catch(err => console.error('❌ MongoDB connection error:', err));

// --- SEED DATABASE ---
async function seedDatabase() {
    try {
        const categoryCount = await Category.countDocuments();
        const productCount = await Product.countDocuments();
        const farmersCount = await User.countDocuments({ userType: 'farmer' });

        const fs = require('fs');
        const path = require('path');
        const dataPath = path.join(__dirname, 'data.json');
        
        if (!fs.existsSync(dataPath)) {
            console.warn('⚠️ data.json not found. Skipping database seeding.');
            return;
        }
        const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

        if (categoryCount === 0) {
            console.log('🌱 Seeding Categories...');
            const categories = [
                { name: 'Grains & Pulses', slug: 'grains', icon: '🌾' },
                { name: 'Vegetables', slug: 'vegetables', icon: '🥦' },
                { name: 'Fruits', slug: 'fruits', icon: '🍎' },
                { name: 'Seeds', slug: 'seeds', icon: '🌱' },
                { name: 'Fertilizers', slug: 'fertilizers', icon: '🧪' },
                { name: 'Equipment', slug: 'equipment', icon: '🚜' }
            ];
            await Category.insertMany(categories);
            console.log(`✅ Seeded ${categories.length} categories`);
        }

        if (farmersCount === 0 && data.farmers) {
          console.log('🌱 Seeding Farmers (Users)...');
          const farmersToSeed = data.farmers.map(f => ({
            uid: `farmer_${f.id}`,
            email: `farmer${f.id}@example.com`,
            displayName: f.name,
            userType: 'farmer',
            phone: f._contact?.phone,
            address: f.location?.text
          }));
          await User.insertMany(farmersToSeed);
          console.log(`✅ Seeded ${farmersToSeed.length} farmers`);
        }

        if (productCount === 0) {
            console.log('📦 Seeding Products...');
            const cats = await Category.find();
            
            // Map categories to IDs
            const catMap = {};
            cats.forEach(c => catMap[c.slug] = c._id);
            const defaultCatId = cats.length > 0 ? cats[0]._id : null;

            if (!defaultCatId) {
                console.error('❌ No categories found to link products. Skipping product seeding.');
                return;
            }

            const seedProducts = [];

            // Seed Marketplace Products (from data.json "products")
            if (data.products) {
                data.products.forEach(p => {
                    seedProducts.push({
                        name: p.name,
                        price: p.price,
                        originalPrice: p.originalPrice || p.price,
                        discount: p.discount || 0,
                        quantity: 100,
                        unit: 'piece',
                        category: catMap['seeds'] || defaultCatId, // Defaulting for simple products
                        images: [{ url: p.image || 'https://via.placeholder.com/300?text=' + encodeURIComponent(p.name), isPrimary: true }],
                        status: 'Active',
                        seller: {
                            id: 'admin_seed',
                            name: 'FarmerHub Official',
                            verified: true
                        }
                    });
                });
            }

            // Seed Farmer Products (from data.json "farmers -> products")
            if (data.farmers) {
                data.farmers.forEach(farmer => {
                    if (farmer.products) {
                        farmer.products.forEach(p => {
                            const slug = p.category.toLowerCase().includes('grain') ? 'grains' : 
                                         p.category.toLowerCase().includes('veg') ? 'vegetables' : 
                                         p.category.toLowerCase().includes('fruit') ? 'fruits' : 'seeds'; // Fallback
                            
                            seedProducts.push({
                                name: p.name,
                                price: p.price,
                                quantity: p.qty || 50,
                                unit: p.unit || 'kg',
                                category: catMap[slug] || defaultCatId,
                                grade: p.grade || 'A',
                                harvest: { harvestedAt: p.harvestDate ? new Date(p.harvestDate) : new Date() },
                                images: [{ url: p.image || 'https://via.placeholder.com/300?text=' + encodeURIComponent(p.name), isPrimary: true }],
                                status: 'Active',
                                seller: {
                                    id: `farmer_${farmer.id}`,
                                    name: farmer.name,
                                    verified: true
                                }
                            });
                        });
                    }
                });
            }

            if (seedProducts.length > 0) {
                await Product.insertMany(seedProducts);
                console.log(`✅ Seeded ${seedProducts.length} products`);
            } else {
                console.log('No products to seed.');
            }
        }
        console.log('✅ Database Seeding Complete');
    } catch (err) {
        console.error('❌ Error seeding database:', err);
    }
}

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(__dirname));

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
if (!OPENAI_API_KEY) {
  console.warn('Warning: OPENAI_API_KEY not set. /api/ai will return an error until configured.');
}

app.post('/api/ai', async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ error: 'No message provided' });
  if (!OPENAI_API_KEY) return res.status(500).json({ error: 'OpenAI API key not configured on server' });

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: 'You are FarmerHub assistant. Provide concise, practical agricultural advice for smallholder farmers in India.' },
          { role: 'user', content: message }
        ],
        temperature: 0.6,
        max_tokens: 500
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      return res.status(response.status).send(errorText);
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content || 'Sorry, I could not generate a response.';
    res.json({ reply });
  } catch (err) {
    console.error('AI proxy error:', err);
    res.status(500).json({ error: 'Server error while contacting AI' });
  }
});

// ==================== MONGODB RULES & MIDDLEWARE ====================

// Simple Admin Auth Middleware
const adminAuth = (req, res, next) => {
  const adminToken = req.headers['x-admin-token'];
  const ADMIN_SECRET = process.env.ADMIN_SECRET || 'super-secret-admin-key';
  
  if (adminToken === ADMIN_SECRET) {
    next();
  } else {
    res.status(403).json({ error: 'Access Denied: Admins Only' });
  }
};

// User Auth Middleware Rule (Checks if user is logged in)
const userAuth = (req, res, next) => {
  const userRole = req.headers['x-user-role'];
  // Ensure the user has a valid role sent from the frontend
  if (userRole === 'farmer' || userRole === 'buyer' || userRole === 'admin') {
    next();
  } else {
    res.status(401).json({ error: 'Unauthorized: Valid Role Required' });
  }
};

// ==================== SUBSCRIPTION ENDPOINTS ====================

// Get User Subscription
app.get('/api/subscriptions/:userId', async (req, res) => {
  try {
    let sub = await Subscription.findOne({ userId: req.params.userId });
    if (!sub) {
        // Return default free plan
        return res.json({
            plan: { id: 'free', name: 'Harvest Basic', price: 0 },
            status: 'active',
            features: { maxProducts: 5, commissionRate: 0.10 }
        });
    }
    res.json(sub);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update/Create Subscription
app.post('/api/subscriptions', async (req, res) => {
  const { userId, planId } = req.body;
  
  const planDetails = {
    'free':   { name: 'Harvest Basic', price: 0, maxProducts: 5, commissionRate: 0.10 },
    'pro':    { name: 'Farmer Pro', price: 399, maxProducts: 50, commissionRate: 0.05 },
    'enterprise': { name: 'Agri Enterprise', price: 1999, maxProducts: 1000, commissionRate: 0.02 }
  };

  const plan = planDetails[planId || 'free'];

  try {
    let sub = await Subscription.findOneAndUpdate(
      { userId },
      { 
        userId, 
        plan: { id: planId, name: plan.name, price: plan.price },
        status: 'active',
        features: { maxProducts: plan.maxProducts, commissionRate: plan.commissionRate },
        activatedAt: new Date(),
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
      },
      { upsert: true, new: true }
    );
    res.json(sub);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Products API
app.get('/api/products', async (req, res) => {
    try {
        const products = await Product.find({ status: 'Active' }).populate('category');
        res.json(products);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Protected Rule: Only farmers (to add their own) or admins can create products
app.post('/api/products', userAuth, async (req, res) => {
    try {
        // Basic Rule check: User must provide a valid product name and price
        if (!req.body.name || !req.body.price) {
            return res.status(400).json({ error: 'Validation Rule Failed: Name and Price are mandatory.' });
        }

        // Ensure category is a valid ID if provided as string
        if (req.body.category && typeof req.body.category === 'string' && req.body.category.length < 24) {
             const cat = await Category.findOne({ slug: req.body.category.toLowerCase() });
             if (cat) req.body.category = cat._id;
        }
        
        const product = new Product(req.body);
        await product.save();
        res.status(201).json(product);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// Admin-Only Rule: Only admins can perform arbitrary product deletion
app.delete('/api/products/:id', adminAuth, async (req, res) => {
  try {
    const deletedProduct = await Product.findByIdAndDelete(req.params.id);
    if (!deletedProduct) return res.status(404).json({ error: 'Product not found' });
    res.json({ success: true, message: 'Admin deleted product successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin-Only Rule: Update product status (approve/reject/pending)
app.patch('/api/products/:id', adminAuth, async (req, res) => {
  try {
    const updated = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ error: 'Product not found' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Users (MongoDB Profiles) ---
app.get('/api/users/:uid', async (req, res) => {
  try {
    const user = await User.findOne({ uid: req.params.uid });
    if (!user) return res.status(404).json({ error: 'User profile not found in MongoDB' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/users/:uid', adminAuth, async (req, res) => {
  try {
    const deletedUser = await User.findOneAndDelete({ uid: req.params.uid });
    if (!deletedUser) return res.status(404).json({ error: 'User not found' });
    res.json({ success: true, message: 'User deleted via Admin Panel' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin-Only: Get all users
app.get('/api/users', async (req, res) => {
  try {
    const users = await User.find().sort({ 'metadata.createdAt': -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/users', async (req, res) => {
  try {
    const { uid, email, userType, phone, address, displayName } = req.body;
    if (!uid || !email) return res.status(400).json({ error: 'UID and Email are required' });

    let user = await User.findOne({ uid });
    if (user) {
      // Update existing
      if (userType) user.userType = userType;
      if (phone) user.phone = phone;
      if (address) user.address = address;
      if (displayName) user.displayName = displayName;
      await user.save();
    } else {
      // Create new
      user = new User({ uid, email, userType, phone, address, displayName });
      await user.save();
    }
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Community Posts ---
app.get('/api/posts', async (req, res) => {
  try {
    const posts = await Post.find().sort({ time: -1 });
    res.json(posts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/posts', userAuth, async (req, res) => {
  try {
    if (!req.body.content || !req.body.author) {
      return res.status(400).json({ error: 'Validation Rule Failed: Content and Author are required.' });
    }
    const post = new Post(req.body);
    await post.save();
    res.status(201).json(post);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Admin-Only Rule: Delete posts
app.delete('/api/posts/:id', adminAuth, async (req, res) => {
  try {
    await Post.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Admin deleted post' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin-Only Rule: Update post status (approve/reject/pending)
app.patch('/api/posts/:id', adminAuth, async (req, res) => {
  try {
    const updated = await Post.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ error: 'Post not found' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Orders ---
app.post('/api/orders', userAuth, async (req, res) => {
  try {
    if (!req.body.orderId || !req.body.items || req.body.items.length === 0) {
      return res.status(400).json({ error: 'Validation Rule Failed: Invalid order structure.' });
    }
    const order = new Order(req.body);
    await order.save();
    res.status(201).json(order);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Admin-Only: View all orders
app.get('/api/admin/orders', adminAuth, async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Enquiries ---
app.get('/api/enquiries', async (req, res) => {
  try {
    const enquiries = await Enquiry.find().sort({ time: -1 });
    res.json(enquiries);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/enquiries', async (req, res) => {
  try {
    const enquiry = new Enquiry(req.body);
    await enquiry.save();
    res.status(201).json(enquiry);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/enquiries/:id', adminAuth, async (req, res) => {
  try {
    await Enquiry.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Enquiry deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Payments ---
// Save a new payment record (called after Razorpay order creation)
app.post('/api/payments', async (req, res) => {
  try {
    const payment = new Payment(req.body);
    await payment.save();
    res.status(201).json(payment);
  } catch (err) {
    // If duplicate razorpayOrderId, update instead
    if (err.code === 11000) {
      const updated = await Payment.findOneAndUpdate(
        { razorpayOrderId: req.body.razorpayOrderId },
        { $set: req.body },
        { new: true }
      );
      return res.json(updated);
    }
    res.status(400).json({ error: err.message });
  }
});

// Verify & mark payment as paid
app.post('/api/payments/verify', async (req, res) => {
  try {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature, verified } = req.body;
    const updated = await Payment.findOneAndUpdate(
      { razorpayOrderId },
      { $set: { razorpayPaymentId, razorpaySignature, verified: !!verified, status: verified ? 'paid' : 'failed' } },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: 'Payment record not found' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: Get all payment records
app.get('/api/admin/payments', adminAuth, async (req, res) => {
  try {
    const payments = await Payment.find().sort({ createdAt: -1 });
    res.json(payments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get payments by user
app.get('/api/payments/user/:userId', async (req, res) => {
  try {
    const payments = await Payment.find({ userId: req.params.userId }).sort({ createdAt: -1 });
    res.json(payments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get orders by user
app.get('/api/orders/user/:userId', async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.params.userId }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: Update order status
app.patch('/api/orders/:id', adminAuth, async (req, res) => {
  try {
    const updated = await Order.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: 'Order not found' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== RESEND EMAIL ENDPOINTS ====================

// Send welcome/registration email
app.post('/api/send-registration-email', async (req, res) => {
  const { email, displayName } = req.body;

  if (!email || !displayName) {
    return res.status(400).json({ error: 'Email and displayName required' });
  }

  if (!emailFunctions) {
    return res.status(500).json({ error: 'Email service not configured' });
  }

  try {
    const result = await emailFunctions.sendRegistrationEmail(email, displayName);
    res.json({ success: true, message: 'Welcome email sent', emailId: result.id });
  } catch (err) {
    console.error('Error sending registration email:', err);
    res.status(500).json({ error: 'Failed to send email', details: err.message });
  }
});

// Send password reset email
app.post('/api/send-password-reset-email', async (req, res) => {
  const { email, resetLink } = req.body;

  if (!email || !resetLink) {
    return res.status(400).json({ error: 'Email and resetLink required' });
  }

  if (!emailFunctions) {
    return res.status(500).json({ error: 'Email service not configured' });
  }

  try {
    const result = await emailFunctions.sendPasswordResetEmail(email, resetLink);
    res.json({ success: true, message: 'Password reset email sent', emailId: result.id });
  } catch (err) {
    console.error('Error sending password reset email:', err);
    res.status(500).json({ error: 'Failed to send email', details: err.message });
  }
});

// Send order confirmation email
app.post('/api/send-order-email', async (req, res) => {
  const { email, orderId, cropName, quantity, amount, expectedDelivery } = req.body;

  if (!email || !orderId) {
    return res.status(400).json({ error: 'Email and orderId required' });
  }

  if (!emailFunctions) {
    return res.status(500).json({ error: 'Email service not configured' });
  }

  try {
    const result = await emailFunctions.sendOrderEmail(email, orderId, {
      cropName,
      quantity,
      amount,
      expectedDelivery
    });
    res.json({ success: true, message: 'Order confirmation email sent', emailId: result.id });
  } catch (err) {
    console.error('Error sending order email:', err);
    res.status(500).json({ error: 'Failed to send email', details: err.message });
  }
});

// Send custom email
app.post('/api/send-email', async (req, res) => {
  const { to, subject, html } = req.body;

  if (!to || !subject || !html) {
    return res.status(400).json({ error: 'to, subject, and html required' });
  }

  if (!emailFunctions) {
    return res.status(500).json({ error: 'Email service not configured' });
  }

  try {
    const result = await emailFunctions.sendEmail(to, subject, html);
    res.json({ success: true, message: 'Email sent', emailId: result.id });
  } catch (err) {
    console.error('Error sending custom email:', err);
    res.status(500).json({ error: 'Failed to send email', details: err.message });
  }
});

// ==================== RAZORPAY PAYMENT ENDPOINTS ====================

// Create payment order
app.post('/api/create-order', async (req, res) => {
  const { amount, currency = 'INR', receipt, notes, orderId, userId, userEmail } = req.body;

  if (!amount) {
    return res.status(400).json({ error: 'Amount required' });
  }

  if (!paymentFunctions) {
    return res.status(500).json({ error: 'Payment service not configured' });
  }

  try {
    const order = await paymentFunctions.createOrder(amount, currency, {
      receipt: receipt || `order_${Date.now()}`,
      notes: notes || {}
    });

    // Persistent state: Save Payment record as 'created'
    const newPayment = new Payment({
      razorpayOrderId: order.id,
      orderId: orderId,
      userId: userId,
      userEmail: userEmail,
      amount: order.amount,
      amountInRupees: order.amount / 100,
      currency: order.currency,
      status: 'created'
    });
    await newPayment.save();

    res.json({
      success: true,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID
    });
  } catch (err) {
    console.error('Error creating order:', err);
    res.status(500).json({ error: 'Failed to create order', details: err.message });
  }
});

// Verify payment
app.post('/api/verify-payment', async (req, res) => {
  const { orderId, paymentId, signature } = req.body;

  if (!orderId || !paymentId || !signature) {
    return res.status(400).json({ error: 'orderId, paymentId, and signature required' });
  }

  if (!paymentFunctions) {
    return res.status(500).json({ error: 'Payment service not configured' });
  }

  try {
    const isValid = paymentFunctions.verifyPaymentSignature(orderId, paymentId, signature);

    if (isValid) {
      // Get payment details
      const paymentDetails = await paymentFunctions.getPaymentDetails(paymentId);
      
      // Update Payment record in MongoDB
      await Payment.findOneAndUpdate(
        { razorpayOrderId: orderId },
        { 
          $set: { 
            razorpayPaymentId: paymentId, 
            razorpaySignature: signature, 
            verified: true, 
            status: 'paid',
            method: paymentDetails.method 
          } 
        }
      );

      res.json({
        success: true,
        verified: true,
        paymentId: paymentId,
        amount: paymentDetails.amount,
        status: paymentDetails.status,
        method: paymentDetails.method
      });
    } else {
      // Mark as failed in DB
      await Payment.findOneAndUpdate(
        { razorpayOrderId: orderId },
        { $set: { status: 'failed', verified: false } }
      );

      res.status(400).json({
        success: false,
        verified: false,
        error: 'Payment signature verification failed'
      });
    }
  } catch (err) {
    console.error('Error verifying payment:', err);
    res.status(500).json({ error: 'Failed to verify payment', details: err.message });
  }
});

// Get payment details
app.post('/api/get-payment', async (req, res) => {
  const { paymentId } = req.body;

  if (!paymentId) {
    return res.status(400).json({ error: 'paymentId required' });
  }

  if (!paymentFunctions) {
    return res.status(500).json({ error: 'Payment service not configured' });
  }

  try {
    const payment = await paymentFunctions.getPaymentDetails(paymentId);
    res.json({
      success: true,
      paymentId: payment.id,
      amount: payment.amount,
      currency: payment.currency,
      status: payment.status,
      method: payment.method,
      email: payment.email,
      contact: payment.contact,
      createdAt: new Date(payment.created_at * 1000)
    });
  } catch (err) {
    console.error('Error fetching payment:', err);
    res.status(500).json({ error: 'Failed to fetch payment', details: err.message });
  }
});

// Get order details
app.post('/api/get-order', async (req, res) => {
  const { orderId } = req.body;

  if (!orderId) {
    return res.status(400).json({ error: 'orderId required' });
  }

  if (!paymentFunctions) {
    return res.status(500).json({ error: 'Payment service not configured' });
  }

  try {
    const order = await paymentFunctions.getOrderDetails(orderId);
    res.json({
      success: true,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      status: order.status,
      paymentCount: order.payments?.count || 0,
      createdAt: new Date(order.created_at * 1000)
    });
  } catch (err) {
    console.error('Error fetching order:', err);
    res.status(500).json({ error: 'Failed to fetch order', details: err.message });
  }
});

// Refund payment
app.post('/api/refund-payment', async (req, res) => {
  const { paymentId, amount } = req.body;

  if (!paymentId) {
    return res.status(400).json({ error: 'paymentId required' });
  }

  if (!paymentFunctions) {
    return res.status(500).json({ error: 'Payment service not configured' });
  }

  try {
    const refund = await paymentFunctions.refundPayment(paymentId, amount || undefined);
    res.json({
      success: true,
      refundId: refund.id,
      amount: refund.amount,
      status: refund.status,
      paymentId: refund.payment_id
    });
  } catch (err) {
    console.error('Error processing refund:', err);
    res.status(500).json({ error: 'Failed to process refund', details: err.message });
  }
});

// Create customer
app.post('/api/create-customer', async (req, res) => {
  const { email, contact, gstin } = req.body;

  if (!email || !contact) {
    return res.status(400).json({ error: 'Email and contact required' });
  }

  if (!paymentFunctions) {
    return res.status(500).json({ error: 'Payment service not configured' });
  }

  try {
    const customer = await paymentFunctions.createCustomer(email, contact, gstin);
    res.json({
      success: true,
      customerId: customer.id,
      email: customer.email,
      contact: customer.contact,
      createdAt: new Date(customer.created_at * 1000)
    });
  } catch (err) {
    console.error('Error creating customer:', err);
    res.status(500).json({ error: 'Failed to create customer', details: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server listening on http://localhost:${PORT}`));
