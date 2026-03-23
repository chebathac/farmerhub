// ==================== DATA & VARIABLES ====================
let cart = [];
let currentUser = null;
let currentUserPhone = null;
let currentUserType = null;
let isLoggedIn = false;

// ==================== DATABASE CONFIGURATION ====================
let useFirestore = true;

function getFirebaseAuth() {
  if (typeof firebase === 'undefined' || !firebase.auth) return null;
  return firebase.auth();
}

function getFirestoreDb() {
  if (typeof firebase === 'undefined' || !firebase.firestore) return null;
  return firebase.firestore();
}

function getApiBaseUrl() {
  return (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') 
    ? 'http://localhost:3000' 
    : '';
}

async function saveOrderToMongoDB(orderData) {
  try {
    const baseUrl = getApiBaseUrl();
    const response = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-role': currentUserType || 'buyer' 
      },
      body: JSON.stringify(orderData)
    });
    if (!response.ok) throw new Error('Failed to save order to MongoDB');
    return await response.json();
  } catch (err) {
    console.error('Error saving order to MongoDB:', err);
    // Even if it fails, we continue locally for now but log it
    return null;
  }
}

async function fetchProductsFromMongoDB() {
  try {
    const baseUrl = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') 
      ? 'http://localhost:3000' 
      : '';
    const response = await fetch(`${baseUrl}/api/products`);
    const data = await response.json();
    if (data && data.length > 0) {
        if (typeof products !== 'undefined') {
            products.length = 0;
            data.forEach(p => products.push(p));
        }
        if (typeof renderMarketplace === 'function') renderMarketplace();
    }
  } catch (err) {
    console.warn('MongoDB products fetch failed:', err);
  }
}

// Keep the old name for compatibility if needed, but point to MongoDB
const fetchProductsFromFirestore = fetchProductsFromMongoDB;

async function fetchCommunityPostsFromMongoDB() {
  try {
    const baseUrl = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') 
      ? 'http://localhost:3000' 
      : '';
    const response = await fetch(`${baseUrl}/api/posts`);
    const data = await response.json();
    if (data && data.length > 0) {
        if (typeof communityPosts !== 'undefined') {
            communityPosts.length = 0;
            data.forEach(p => communityPosts.push(p));
        }
        if (typeof renderCommunityPosts === 'function') renderCommunityPosts();
    }
  } catch (err) {
    console.warn('MongoDB posts fetch failed:', err);
  }
}

// Keep the old name for compatibility if needed, but point to MongoDB
const fetchCommunityPostsFromFirestore = fetchCommunityPostsFromMongoDB;

// Translation dictionary for simple internationalization
const translations = {
  en: {
    navHome: "🏠 Home",
    navBuy: "🛍️ Buy",
    navSell: "📦 Sell",
    navPrices: "📊 Prices",
    navEquipment: "🚜 Equipment",
    navFarmers: "👨‍🌾 Farmers",
    navDisease: "🦠 Disease Info",
    navInsurance: "🛡️ Insurance",
    navLoans: "💰 Loans",
    navSupport: "💬 Chat Support",
    navCommunity: "👥 Community",
    navDashboard: "📈 Dashboard",
    searchPlaceholder: "Search seeds, fertilizers, equipment...",
    loginBtn: "👤 Login",
    cartBtn: "🛒 Cart",
    homeCategoriesTitle: "📚 Quick Categories",
    buyTitle: "🛍️ Shop Agricultural Products",
    socialFollow: "📱 Follow Us",
    socialFacebook: "📘 Facebook",
    socialWhatsApp: "🟢 WhatsApp"
  },
  ta: {
    navHome: "🏠 முகப்பு",
    navBuy: "🛍️ வாங்க",
    navSell: "📦 விற்க",
    navPrices: "📊 விலைப்பட்டியல்",
    navEquipment: "🚜 உபகரணங்கள்",
    navFarmers: "👨‍🌾 விவசாயிகள்",
    navDisease: "🦠 நோய் தகவல்",
    navInsurance: "🛡️ காப்பீடு",
    navLoans: "💰 கடன்",
    navSupport: "💬 குழு ஆதரவு",
    navCommunity: "👥 சமுதாயம்",
    navDashboard: "📈 டாஷ்போர்டு",
    searchPlaceholder: "விதைகள், உரங்கள், உபகரணங்கள் தேடவும்...",
    loginBtn: "👤 உள்நுழைவு",
    cartBtn: "🛒 வண்டி",
    homeCategoriesTitle: "📚 விரைவு பிரிவுகள்",
    buyTitle: "🛍️ வேளாண் பொருட்களை வாங்கவும்",
    socialFollow: "📱 எங்களை பின்தொடரவும்",
    socialFacebook: "📘 பேஸ்புக்",
    socialWhatsApp: "🟢 வாட்ஸ்அப்"
  },
  hi: {
    navHome: "🏠 होम",
    navBuy: "🛍️ खरीदें",
    navSell: "📦 बेचें",
    navPrices: "📊 कीमतें",
    navEquipment: "🚜 उपकरण",
    navFarmers: "👨‍🌾 किसान",
    navDisease: "🦠 रोग जानकारी",
    navInsurance: "🛡️ बीमा",
    navLoans: "💰 ऋण",
    navSupport: "💬 चैट सहायता",
    navCommunity: "👥 समुदाय",
    navDashboard: "📈 डैशबोर्ड",
    searchPlaceholder: "बीज, उर्वरक, उपकरण खोजें...",
    loginBtn: "👤 लॉगिन",
    cartBtn: "🛒 कार्ट",
    homeCategoriesTitle: "📚 त्वरित श्रेणियां",
    buyTitle: "🛍️ कृषि उत्पाद खरीदें",
    socialFollow: "📱 हमें फ़ॉलो करें",
    socialFacebook: "📘 फेसबुक",
    socialWhatsApp: "🟢 व्हाट्सएप"
  }
};


// Sample products database
const products = [
  {
    id: 1,
    name: "Hybrid Rice Seeds",
    price: 450,
    originalPrice: 600,
    rating: 4.8,
    reviews: 2500,
    discount: 25,
    delivery: "Free",
    image: "🌱"
  },
  {
    id: 2,
    name: "NPK Fertilizer 20-20-20",
    price: 350,
    originalPrice: 500,
    rating: 4.5,
    reviews: 1800,
    discount: 30,
    delivery: "2-Day",
    image: "🧪"
  },
  {
    id: 3,
    name: "Organic Pesticide 1L",
    price: 280,
    originalPrice: 400,
    rating: 5.0,
    reviews: 3200,
    discount: 30,
    delivery: "Free",
    image: "🐝"
  },
  {
    id: 4,
    name: "Drip Irrigation Kit",
    price: 2500,
    originalPrice: 3500,
    rating: 4.4,
    reviews: 980,
    discount: 28,
    delivery: "3-Day",
    image: "💧"
  },
  {
    id: 5,
    name: "Micro Nutrient Mix",
    price: 180,
    originalPrice: 250,
    rating: 4.6,
    reviews: 450,
    discount: 28,
    delivery: "Free",
    image: "⚗️"
  },
  {
    id: 6,
    name: "Organic Jute Twine",
    price: 120,
    originalPrice: 180,
    rating: 4.3,
    reviews: 320,
    discount: 33,
    delivery: "Free",
    image: "🧵"
  }
];

// ==================== FARMERS DATA ====================
const farmers = [
  {
    id: 1,
    name: 'Ramesh Kumar',
    image: '👨‍🌾',
    imageUrl: 'https://via.placeholder.com/64?text=RK',
    identity: {
      village: 'Poondi',
      district: 'Thiruvallur',
      state: 'Tamil Nadu',
      verified: true,
      yearsExperience: 12,
      farmingType: 'Organic'
    },
    overview: {
      totalLand: '≈ 5 acres',
      majorCrops: ['Rice', 'Tomatoes', 'Green Chillies'],
      farmingMethod: 'Intercropping, organic manure',
      waterSource: 'Borewell + seasonal rainfed',
      seasonalAvailability: 'Tomatoes (Nov-Mar), Rice (Monsoon)'
    },
    products: [
      { id: 'p1', name: 'Tomato - Fresh Harvest', image: '🍅', category: 'Vegetable', price: 18, unit: 'kg', qty: 120, harvestDate: '2026-03-10', grade: 'A' },
      { id: 'p2', name: 'Basmati Rice (Local)', image: '🌾', category: 'Grain', price: 48, unit: 'kg', qty: 300, harvestDate: '2025-11-01', grade: 'A+' }
    ],
    ratings: {
      avg: 4.6,
      count: 142,
      reviews: [
        { by: 'S. Kumar', text: 'Very fresh tomatoes, good packing.', photos: ['🍅'] },
        { by: 'Latha', text: 'Timely delivery and good quality rice.' }
      ]
    },
    location: {
      text: 'Poondi, Thiruvallur, TN',
      approxRadiusKm: 30
    },
    delivery: {
      homeDelivery: true,
      pickup: true,
      deliveryRadiusKm: 30
    },
    trust: {
      verifiedByPlatform: true,
      successfulOrders: 320,
      repeatBuyersPercent: 26,
      joinedYear: 2016
    },
    // internal contact (not public)
    _contact: { phone: '9876543210' }
  },
  {
    id: 2,
    name: 'Asha Devi',
    image: '👩‍🌾',
    identity: {
      village: 'Kanchipuram Rural',
      district: 'Kanchipuram',
      state: 'Tamil Nadu',
      verified: true,
      yearsExperience: 8,
      farmingType: 'Natural'
    },
    overview: {
      totalLand: '≈ 3 acres',
      majorCrops: ['Millets', 'Pulses'],
      farmingMethod: 'Seed saving, minimal tillage',
      waterSource: 'Rainfed',
      seasonalAvailability: 'Millets (Year-round), Pulses (Oct-Jan)'
    },
    products: [
      { id: 'p3', name: 'Pearl Millet (Bajra)', image: '🌾', category: 'Grain', price: 32, unit: 'kg', qty: 200, harvestDate: '2026-01-15', grade: 'A' }
    ],
    ratings: { avg: 4.8, count: 86, reviews: [{ by: 'Rani', text: 'Excellent millet, cooks well.' }] },
    location: { text: 'Kanchipuram Rural, Kanchipuram, TN', approxRadiusKm: 25 },
    delivery: { homeDelivery: true, pickup: true, deliveryRadiusKm: 25 },
    trust: { verifiedByPlatform: true, successfulOrders: 180, repeatBuyersPercent: 34, joinedYear: 2019 },
    _contact: { phone: '9123456780' }
  },
  {
    id: 3,
    name: 'Mohan Lal',
    image: '👨‍🌾',
    identity: { village: 'Kavalur', district: 'Vellore', state: 'Tamil Nadu', verified: true, yearsExperience: 20, farmingType: 'Conventional' },
    overview: { totalLand: '≈ 12 acres', majorCrops: ['Cotton', 'Groundnut'], farmingMethod: 'Drip irrigation, soil testing', waterSource: 'Borewell', seasonalAvailability: 'Cotton (June-Oct)' },
    products: [{ id: 'p4', name: 'Raw Cotton Bales', image: '🧺', category: 'Fiber', price: 260, unit: 'kg', qty: 50, harvestDate: '2025-12-01', grade: 'B' }],
    ratings: { avg: 4.4, count: 64, reviews: [{ by: 'Anand', text: 'Good quality cotton.' }] },
    location: { text: 'Kavalur, Vellore, TN', approxRadiusKm: 40 },
    delivery: { homeDelivery: false, pickup: true, deliveryRadiusKm: 40 },
    trust: { verifiedByPlatform: true, successfulOrders: 95, repeatBuyersPercent: 18, joinedYear: 2012 },
    _contact: { phone: '9988776655' }
  },
  // additional sample farmers
  {
    id: 4,
    name: 'Priya R.',
    image: '👩‍🌾',
    imageUrl: 'https://via.placeholder.com/64?text=PR',
    identity: { village: 'Salem', district: 'Salem', state: 'Tamil Nadu', verified: true, yearsExperience: 5, farmingType: 'Organic' },
    overview: { totalLand: '≈ 4 acres', majorCrops: ['Spinach', 'Beans'], farmingMethod: 'Organic fertilizers', waterSource: 'Canal', seasonalAvailability: 'Spinach (Jan-Jun)' },
    products: [{ id: 'p5', name: 'Spinach Bunch', image: '🥬', category: 'Vegetable', price: 12, unit: 'kg', qty: 150, harvestDate: '2026-02-20', grade: 'A' }],
    ratings: { avg: 4.7, count: 58, reviews: [{ by: 'Sita', text: 'Fresh produce!' }] },
    location: { text: 'Salem, TN', approxRadiusKm: 20 }, delivery: { homeDelivery: true, pickup: true, deliveryRadiusKm: 20 },
    trust: { verifiedByPlatform: true, successfulOrders: 80, repeatBuyersPercent: 40, joinedYear: 2020 }, _contact: { phone: '9100000004' }
  },
  {
    id: 5,
    name: 'Vijay Kumar',
    image: '👨‍🌾',
    imageUrl: 'https://via.placeholder.com/64?text=VK',
    identity: { village: 'Coimbatore', district: 'Coimbatore', state: 'Tamil Nadu', verified: false, yearsExperience: 10, farmingType: 'Conventional' },
    overview: { totalLand: '≈ 6 acres', majorCrops: ['Sugarcane'], farmingMethod: 'Chemical fertilizers', waterSource: 'Borewell', seasonalAvailability: 'Sugarcane (Year-round)' },
    products: [{ id: 'p6', name: 'Sugarcane Stalk', image: '🌿', category: 'Crop', price: 5, unit: 'kg', qty: 1000, harvestDate: '2026-04-01', grade: 'B' }],
    ratings: { avg: 4.2, count: 32, reviews: [{ by: 'Arun', text: 'Fair price.' }] },
    location: { text: 'Coimbatore, TN', approxRadiusKm: 50 }, delivery: { homeDelivery: false, pickup: true, deliveryRadiusKm: 50 },
    trust: { verifiedByPlatform: false, successfulOrders: 45, repeatBuyersPercent: 20, joinedYear: 2018 }, _contact: { phone: '9100000005' }
  },
  {
    id: 6,
    name: 'Lakshmi N.',
    image: '👩‍🌾',
    imageUrl: 'https://via.placeholder.com/64?text=LN',
    identity: { village: 'Madurai', district: 'Madurai', state: 'Tamil Nadu', verified: true, yearsExperience: 7, farmingType: 'Natural' },
    overview: { totalLand: '≈ 2 acres', majorCrops: ['Banana'], farmingMethod: 'Natural pesticides', waterSource: 'Rainfed', seasonalAvailability: 'Banana (Year-round)' },
    products: [{ id: 'p7', name: 'Bananas', image: '🍌', category: 'Fruit', price: 30, unit: 'dozen', qty: 200, harvestDate: '2026-05-01', grade: 'A' }],
    ratings: { avg: 4.9, count: 120, reviews: [{ by: 'Meena', text: 'Sweet and fresh!' }] },
    location: { text: 'Madurai, TN', approxRadiusKm: 15 }, delivery: { homeDelivery: true, pickup: true, deliveryRadiusKm: 15 },
    trust: { verifiedByPlatform: true, successfulOrders: 200, repeatBuyersPercent: 80, joinedYear: 2021 }, _contact: { phone: '9100000006' }
  },
  {
    id: 7,
    name: 'Arun P.',
    image: '👨‍🌾', imageUrl: 'https://via.placeholder.com/64?text=AP',
    identity: { village: 'Trichy', district: 'Trichy', state: 'Tamil Nadu', verified: true, yearsExperience: 9, farmingType: 'Organic' },
    overview: { totalLand: '≈ 7 acres', majorCrops: ['Paddy'], farmingMethod: 'Organic compost', waterSource: 'Canal', seasonalAvailability: 'Paddy (Monsoon)' },
    products: [{ id: 'p8', name: 'Paddy Rice', image: '🌾', category: 'Grain', price: 40, unit: 'kg', qty: 400, harvestDate: '2026-07-01', grade: 'A' }],
    ratings: { avg: 4.5, count: 70, reviews: [{ by: 'Ram', text: 'Good yield.' }] },
    location: { text: 'Trichy, TN', approxRadiusKm: 30 }, delivery: { homeDelivery: true, pickup: true, deliveryRadiusKm: 30 },
    trust: { verifiedByPlatform: true, successfulOrders: 110, repeatBuyersPercent: 50, joinedYear: 2017 }, _contact: { phone: '9100000007' }
  },
  {
    id: 8,
    name: 'Sangeeta K.',
    image: '👩‍🌾', imageUrl: 'https://via.placeholder.com/64?text=SK',
    identity: { village: 'Chennai', district: 'Chennai', state: 'Tamil Nadu', verified: false, yearsExperience: 4, farmingType: 'Hydroponic' },
    overview: { totalLand: '≈ 1 acre', majorCrops: ['Lettuce'], farmingMethod: 'Hydroponics', waterSource: 'Recycled', seasonalAvailability: 'Lettuce (Year-round)' },
    products: [{ id: 'p9', name: 'Hydroponic Lettuce', image: '🥬', category: 'Vegetable', price: 60, unit: 'kg', qty: 80, harvestDate: '2026-03-15', grade: 'A' }],
    ratings: { avg: 4.3, count: 30, reviews: [{ by: 'Nina', text: 'Nice texture.' }] },
    location: { text: 'Chennai, TN', approxRadiusKm: 10 }, delivery: { homeDelivery: true, pickup: false, deliveryRadiusKm: 10 },
    trust: { verifiedByPlatform: false, successfulOrders: 38, repeatBuyersPercent: 15, joinedYear: 2022 }, _contact: { phone: '9100000008' }
  },
  {
    id: 9,
    name: 'Raju M.',
    image: '👨‍🌾', imageUrl: 'https://via.placeholder.com/64?text=RM',
    identity: { village: 'Tirunelveli', district: 'Tirunelveli', state: 'Tamil Nadu', verified: true, yearsExperience: 11, farmingType: 'Conventional' },
    overview: { totalLand: '≈ 9 acres', majorCrops: ['Banana'], farmingMethod: 'Fertilizers', waterSource: 'Borewell', seasonalAvailability: 'Banana (Year-round)' },
    products: [{ id: 'p10', name: 'Banana Bunch', image: '🍌', category: 'Fruit', price: 25, unit: 'kg', qty: 250, harvestDate: '2026-04-20', grade: 'A' }],
    ratings: { avg: 4.1, count: 45, reviews: [{ by: 'Suresh', text: 'Satisfactory.' }] },
    location: { text: 'Tirunelveli, TN', approxRadiusKm: 35 }, delivery: { homeDelivery: true, pickup: true, deliveryRadiusKm: 35 },
    trust: { verifiedByPlatform: true, successfulOrders: 90, repeatBuyersPercent: 30, joinedYear: 2014 }, _contact: { phone: '9100000009' }
  },
  {
    id: 10,
    name: 'Deepa S.',
    image: '👩‍🌾', imageUrl: 'https://via.placeholder.com/64?text=DS',
    identity: { village: 'Erode', district: 'Erode', state: 'Tamil Nadu', verified: true, yearsExperience: 6, farmingType: 'Organic' },
    overview: { totalLand: '≈ 4 acres', majorCrops: ['Turmeric'], farmingMethod: 'Organic practices', waterSource: 'River', seasonalAvailability: 'Turmeric (Oct-Mar)' },
    products: [{ id: 'p11', name: 'Turmeric Rhizomes', image: '🌿', category: 'Spice', price: 100, unit: 'kg', qty: 200, harvestDate: '2026-03-30', grade: 'A+' }],
    ratings: { avg: 4.6, count: 52, reviews: [{ by: 'Anu', text: 'Very good turmeric.' }] },
    location: { text: 'Erode, TN', approxRadiusKm: 25 }, delivery: { homeDelivery: true, pickup: true, deliveryRadiusKm: 25 },
    trust: { verifiedByPlatform: true, successfulOrders: 120, repeatBuyersPercent: 60, joinedYear: 2019 }, _contact: { phone: '9100000010' }
  },
  {
    id: 11,
    name: 'Kumar G.',
    image: '👨‍🌾', imageUrl: 'https://via.placeholder.com/64?text=KG',
    identity: { village: 'Tiruppur', district: 'Tiruppur', state: 'Tamil Nadu', verified: false, yearsExperience: 13, farmingType: 'Conventional' },
    overview: { totalLand: '≈ 7 acres', majorCrops: ['Wheat'], farmingMethod: 'High yield seeds', waterSource: 'Borewell', seasonalAvailability: 'Wheat (Winter)' },
    products: [{ id: 'p12', name: 'Wheat Grain', image: '🌾', category: 'Grain', price: 38, unit: 'kg', qty: 300, harvestDate: '2026-02-10', grade: 'B' }],
    ratings: { avg: 4.0, count: 40, reviews: [{ by: 'Kajal', text: 'Decent.' }] },
    location: { text: 'Tiruppur, TN', approxRadiusKm: 40 }, delivery: { homeDelivery: false, pickup: true, deliveryRadiusKm: 40 },
    trust: { verifiedByPlatform: false, successfulOrders: 60, repeatBuyersPercent: 22, joinedYear: 2013 }, _contact: { phone: '9100000011' }
  },
  {
    id: 12,
    name: 'Priyanka R.',
    image: '👩‍🌾', imageUrl: 'https://via.placeholder.com/64?text=PR',
    identity: { village: 'Kanchipuram', district: 'Kanchipuram', state: 'Tamil Nadu', verified: true, yearsExperience: 9, farmingType: 'Natural' },
    overview: { totalLand: '≈ 2 acres', majorCrops: ['Coconut'], farmingMethod: 'Natural pest control', waterSource: 'Rainfed', seasonalAvailability: 'Coconut (Year-round)' },
    products: [{ id: 'p13', name: 'Coconut', image: '🥥', category: 'Fruit', price: 80, unit: 'piece', qty: 150, harvestDate: '2026-03-25', grade: 'A' }],
    ratings: { avg: 4.7, count: 75, reviews: [{ by: 'Hari', text: 'Fresh coconut!' }] },
    location: { text: 'Kanchipuram, TN', approxRadiusKm: 20 }, delivery: { homeDelivery: true, pickup: true, deliveryRadiusKm: 20 },
    trust: { verifiedByPlatform: true, successfulOrders: 130, repeatBuyersPercent: 70, joinedYear: 2020 }, _contact: { phone: '9100000012' }
  },
  {
    id: 13,
    name: 'Manoj S.',
    image: '👨‍🌾', imageUrl: 'https://via.placeholder.com/64?text=MS',
    identity: { village: 'Puducherry', district: 'Puducherry', state: 'Puducherry', verified: true, yearsExperience: 14, farmingType: 'Organic' },
    overview: { totalLand: '≈ 8 acres', majorCrops: ['Tomato', 'Chilli'], farmingMethod: 'Organic manure', waterSource: 'Canal', seasonalAvailability: 'Chilli (Jul-Dec)' },
    products: [{ id: 'p14', name: 'Red Chilli', image: '🌶️', category: 'Spice', price: 120, unit: 'kg', qty: 180, harvestDate: '2026-06-10', grade: 'A' }],
    ratings: { avg: 4.5, count: 90, reviews: [{ by: 'Vijay', text: 'Spicy and good quality.' }] },
    location: { text: 'Puducherry', approxRadiusKm: 25 }, delivery: { homeDelivery: true, pickup: true, deliveryRadiusKm: 25 },
    trust: { verifiedByPlatform: true, successfulOrders: 150, repeatBuyersPercent: 55, joinedYear: 2015 }, _contact: { phone: '9100000013' }
  },
  {
    id: 14,
    name: 'Radha K.',
    image: '👩‍🌾', imageUrl: 'https://via.placeholder.com/64?text=RK',
    identity: { village: 'Nagercoil', district: 'Kanyakumari', state: 'Tamil Nadu', verified: false, yearsExperience: 6, farmingType: 'Conventional' },
    overview: { totalLand: '≈ 3 acres', majorCrops: ['Cabbage'], farmingMethod: 'Chemical fertilizers', waterSource: 'Borewell', seasonalAvailability: 'Cabbage (Nov-Feb)' },
    products: [{ id: 'p15', name: 'Cabbage Head', image: '🥬', category: 'Vegetable', price: 25, unit: 'piece', qty: 120, harvestDate: '2026-01-20', grade: 'B' }],
    ratings: { avg: 4.0, count: 35, reviews: [{ by: 'Sasi', text: 'Ok quality.' }] },
    location: { text: 'Nagercoil, TN', approxRadiusKm: 30 }, delivery: { homeDelivery: false, pickup: true, deliveryRadiusKm: 30 },
    trust: { verifiedByPlatform: false, successfulOrders: 50, repeatBuyersPercent: 25, joinedYear: 2019 }, _contact: { phone: '9100000014' }
  },
  {
    id: 15,
    name: 'Suresh P.',
    image: '👨‍🌾', imageUrl: 'https://via.placeholder.com/64?text=SP',
    identity: { village: 'Karur', district: 'Karur', state: 'Tamil Nadu', verified: true, yearsExperience: 10, farmingType: 'Organic' },
    overview: { totalLand: '≈ 5 acres', majorCrops: ['Banana'], farmingMethod: 'Organic pesticides', waterSource: 'River', seasonalAvailability: 'Banana (Year-round)' },
    products: [{ id: 'p16', name: 'Banana Bunch', image: '🍌', category: 'Fruit', price: 28, unit: 'kg', qty: 200, harvestDate: '2026-04-15', grade: 'A' }],
    ratings: { avg: 4.6, count: 60, reviews: [{ by: 'Priya', text: 'Sweet bananas.' }] },
    location: { text: 'Karur, TN', approxRadiusKm: 20 }, delivery: { homeDelivery: true, pickup: false, deliveryRadiusKm: 20 },
    trust: { verifiedByPlatform: true, successfulOrders: 100, repeatBuyersPercent: 60, joinedYear: 2018 }, _contact: { phone: '9100000015' }
  },
  {
    id: 16,
    name: 'Kavitha J.',
    image: '👩‍🌾', imageUrl: 'https://via.placeholder.com/64?text=KJ',
    identity: { village: 'Tiruchengode', district: 'Namakkal', state: 'Tamil Nadu', verified: false, yearsExperience: 7, farmingType: 'Conventional' },
    overview: { totalLand: '≈ 4 acres', majorCrops: ['Groundnut'], farmingMethod: 'Chemical', waterSource: 'Borewell', seasonalAvailability: 'Groundnut (Oct-Feb)' },
    products: [{ id: 'p17', name: 'Groundnut Kernels', image: '🥜', category: 'Nut', price: 120, unit: 'kg', qty: 150, harvestDate: '2026-02-28', grade: 'A' }],
    ratings: { avg: 4.2, count: 40, reviews: [{ by: 'Ravi', text: 'Tasty.' }] },
    location: { text: 'Tiruchengode, TN', approxRadiusKm: 30 }, delivery: { homeDelivery: true, pickup: true, deliveryRadiusKm: 30 },
    trust: { verifiedByPlatform: false, successfulOrders: 70, repeatBuyersPercent: 30, joinedYear: 2021 }, _contact: { phone: '9100000016' }
  },
  {
    id: 17,
    name: 'Madhavan L.',
    image: '👨‍🌾', imageUrl: 'https://via.placeholder.com/64?text=ML',
    identity: { village: 'Tuticorin', district: 'Tuticorin', state: 'Tamil Nadu', verified: true, yearsExperience: 18, farmingType: 'Organic' },
    overview: { totalLand: '≈ 10 acres', majorCrops: ['Coconut'], farmingMethod: 'Organic', waterSource: 'Rainfed', seasonalAvailability: 'Coconut (Year-round)' },
    products: [{ id: 'p18', name: 'Coconut', image: '🥥', category: 'Fruit', price: 85, unit: 'piece', qty: 300, harvestDate: '2026-05-10', grade: 'A' }],
    ratings: { avg: 4.8, count: 140, reviews: [{ by: 'Sundar', text: 'Great coconuts.' }] },
    location: { text: 'Tuticorin, TN', approxRadiusKm: 50 }, delivery: { homeDelivery: true, pickup: true, deliveryRadiusKm: 50 },
    trust: { verifiedByPlatform: true, successfulOrders: 220, repeatBuyersPercent: 75, joinedYear: 2010 }, _contact: { phone: '9100000017' }
  },
  {
    id: 18,
    name: 'Shruthi V.',
    image: '👩‍🌾', imageUrl: 'https://via.placeholder.com/64?text=SV',
    identity: { village: 'Dindigul', district: 'Dindigul', state: 'Tamil Nadu', verified: true, yearsExperience: 12, farmingType: 'Natural' },
    overview: { totalLand: '≈ 6 acres', majorCrops: ['Turmeric'], farmingMethod: 'Natural farming', waterSource: 'Canal', seasonalAvailability: 'Turmeric (Oct-Mar)' },
    products: [{ id: 'p19', name: 'Turmeric', image: '🌿', category: 'Spice', price: 95, unit: 'kg', qty: 250, harvestDate: '2026-03-05', grade: 'A' }],
    ratings: { avg: 4.7, count: 100, reviews: [{ by: 'Meera', text: 'Very aromatic.' }] },
    location: { text: 'Dindigul, TN', approxRadiusKm: 30 }, delivery: { homeDelivery: true, pickup: true, deliveryRadiusKm: 30 },
    trust: { verifiedByPlatform: true, successfulOrders: 170, repeatBuyersPercent: 65, joinedYear: 2016 }, _contact: { phone: '9100000018' }
  },
  {
    id: 19,
    name: 'Vasanth R.',
    image: '👨‍🌾', imageUrl: 'https://via.placeholder.com/64?text=VR',
    identity: { village: 'Salem', district: 'Salem', state: 'Tamil Nadu', verified: false, yearsExperience: 5, farmingType: 'Conventional' },
    overview: { totalLand: '≈ 3 acres', majorCrops: ['Corn'], farmingMethod: 'Chemical', waterSource: 'Borewell', seasonalAvailability: 'Corn (Kharif)' },
    products: [{ id: 'p20', name: 'Corn Kernels', image: '🌽', category: 'Grain', price: 28, unit: 'kg', qty: 180, harvestDate: '2026-06-15', grade: 'B' }],
    ratings: { avg: 4.1, count: 30, reviews: [{ by: 'Raju', text: 'Good quality.' }] },
    location: { text: 'Salem, TN', approxRadiusKm: 25 }, delivery: { homeDelivery: false, pickup: true, deliveryRadiusKm: 25 },
    trust: { verifiedByPlatform: false, successfulOrders: 55, repeatBuyersPercent: 20, joinedYear: 2022 }, _contact: { phone: '9100000019' }
  },
  {
    id: 20,
    name: 'Anitha R.',
    image: '👩‍🌾', imageUrl: 'https://via.placeholder.com/64?text=AR',
    identity: { village: 'Vellore', district: 'Vellore', state: 'Tamil Nadu', verified: true, yearsExperience: 8, farmingType: 'Organic' },
    overview: { totalLand: '≈ 4 acres', majorCrops: ['Tomato', 'Okra'], farmingMethod: 'Organic', waterSource: 'Borewell', seasonalAvailability: 'Okra (May-Sep)' },
    products: [{ id: 'p21', name: 'Okra', image: '🫑', category: 'Vegetable', price: 35, unit: 'kg', qty: 160, harvestDate: '2026-04-25', grade: 'A' }],
    ratings: { avg: 4.5, count: 60, reviews: [{ by: 'Kala', text: 'Crisp okra.' }] },
    location: { text: 'Vellore, TN', approxRadiusKm: 30 }, delivery: { homeDelivery: true, pickup: true, deliveryRadiusKm: 30 },
    trust: { verifiedByPlatform: true, successfulOrders: 90, repeatBuyersPercent: 50, joinedYear: 2019 }, _contact: { phone: '9100000020' }
  }
];

// ==================== PAGE NAVIGATION & RBAC ====================
function showSection(sectionId) {
  // Define role-based permissions
  const roles = {
    guest: ['home', 'prices', 'disease', 'weather', 'register'],
    buyer: ['home', 'buy', 'prices', 'disease', 'weather', 'farmers', 'loans', 'insurance', 'support', 'community', 'profile'],
    farmer: ['home', 'buy', 'sell', 'prices', 'disease', 'weather', 'farmers', 'dashboard', 'loans', 'insurance', 'support', 'community', 'profile'],
    admin: ['home', 'buy', 'sell', 'prices', 'disease', 'weather', 'farmers', 'dashboard', 'loans', 'insurance', 'support', 'community', 'adminPanel', 'profile']
  };

  const userRole = currentUserType || 'guest';
  const allowedSections = roles[userRole === 'admin' ? 'admin' : (isLoggedIn ? userRole : 'guest')];

  // For protected sections, check if user is logged in
  if (!isLoggedIn && !roles.guest.includes(sectionId)) {
    showNotification('🔒 Please login first to access this feature.');
    toggleLoginModal();
    return;
  }

  // Check role permission
  if (!allowedSections.includes(sectionId)) {
    showNotification('🚫 You do not have permission to access ' + sectionId);
    return;
  }

  // Hero Landing management
  const hero = document.getElementById('heroLanding');
  const featStrip = document.querySelector('.features-strip');
  if (sectionId === 'home' && !isLoggedIn) {
    if (hero) hero.style.display = 'block';
    if (featStrip) featStrip.style.display = 'flex';
  } else {
    if (hero) hero.style.display = 'none';
    if (featStrip) featStrip.style.display = 'none';
  }

  // Hide and reset animations for all pages
  const pages = document.querySelectorAll('.page');
  pages.forEach(page => {
    page.classList.add('hidden');
    page.classList.remove('animate-in'); // Reset animation
  });

  // Show selected section with entrance animation
  const selectedPage = document.getElementById(sectionId);
  if (selectedPage) {
    selectedPage.classList.remove('hidden');
    // Rapidly re-add the class to trigger the CSS animation
    setTimeout(() => {
      selectedPage.classList.add('animate-in');
    }, 10);
  }

  // Update navbar active state
  const navLinks = document.querySelectorAll('.nav-link');
  navLinks.forEach(link => link.classList.remove('active'));
  
  // Find link by sectionId in onclick or showAdminPanel for admin
  if (sectionId === 'adminPanel') {
     document.getElementById('navAdminPanel')?.classList.add('active');
  } else {
    document.querySelector(`[onclick*="'${sectionId}'"]`)?.classList.add('active');
  }

  // Reload specific data
  if (sectionId === 'buy') loadMarketProducts();
  if (sectionId === 'adminPanel') loadAdminProducts();
  if (sectionId === 'profile') populateProfileData();

  // Scroll to top
  window.scrollTo(0, 0);
}

// ==================== HEADER FUNCTIONS ====================
function voiceSearch() {
  alert('🎤 Voice search feature coming soon!');
}

function changeLanguage() {
  const lang = document.getElementById('languageSelect').value;
  // set html lang attribute for accessibility
  document.documentElement.lang = lang;

  // pick dictionary (fallback to English)
  const dict = translations[lang] || translations['en'];

  // update each element by id
  Object.keys(dict).forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    if (id === 'searchPlaceholder') {
      el.placeholder = dict[id];
    } else {
      el.textContent = dict[id];
    }
  });
}

// initialize language on page load
window.addEventListener('DOMContentLoaded', () => {
  changeLanguage();
});

function toggleLoginModal() {
  const modal = document.getElementById('loginModal');
  if (modal) modal.classList.toggle('hidden');
}

async function handleGoogleLogin() {
  try {
    if (typeof showNotification === 'function') {
      showNotification('🪐 Signing in with Google...');
    } else {
      console.log('Signing in with Google...');
    }

    const user = await window.loginWithGoogle(window.currentUserType || 'buyer');

    if (user) {
      if (typeof showNotification === 'function') {
        showNotification(`🎉 Welcome, ${user.displayName}!`);
      }
      
      // Send greeting email for new users or everyone login
      sendBackendEmail(user.email, 'Welcome back to FarmerHub! 🌾', `<h3>Hello ${user.displayName},</h3><p>We are glad to see you back on FarmerHub! Your current role is <strong>${window.currentUserType}</strong>.</p><p>Check out the latest crop prices and marketplace items today.</p>`);
      
      toggleLoginModal();
      
      // Auto-switch to their dashboard/market based on role
      // window.currentUserType is set inside loginWithGoogle (firebase-config.js)
      const targetSection = window.currentUserType === 'farmer' ? 'dashboard' : 'buy';
      if (typeof showSection === 'function') {
        showSection(targetSection);
      }
    }
  } catch (err) {
    console.error('Google Login handler error:', err);
    if (err.code === 'auth/popup-closed-by-user') {
      console.log('Login popup closed by user');
    } else {
      if (typeof showNotification === 'function') {
        showNotification('❌ Google Login failed: ' + err.message);
      } else {
        alert('Google Login failed: ' + err.message);
      }
    }
  }
}

function toggleCart() {
  const cartModal = document.getElementById('cartModal');
  cartModal.classList.toggle('hidden');
  if (!cartModal.classList.contains('hidden')) {
    updateCartDisplay();
  }
}

// open WhatsApp chat or app
function openWhatsApp() {
  const phone = '919019944302'; // Updated to 9019944302
  const url = `https://wa.me/${phone}`;
  window.open(url, '_blank');
}

function openWhatsAppGroup() {
  const groupUrl = 'https://chat.whatsapp.com/HPObFvNteYXHnhU3k1RjkL';
  window.open(groupUrl, '_blank');
}

function handleLogin(event) {
  event.preventDefault();
  isLoggedIn = true;
  currentUser = 'Rajesh Kumar';
  toggleLoginModal();
  alert('✅ Login successful! Welcome ' + currentUser);
  location.reload();
}

// ==================== NEW LOGIN FUNCTIONS ====================

function setUserType(type) {
  currentUserType = type;
  document.querySelectorAll('.user-type-btn').forEach(btn => {
    btn.classList.remove('active');
    if (btn.dataset.type === type) btn.classList.add('active');
  });
}

function togglePasswordVisibility(fieldId, eyeId) {
  // Handle backward compatibility - if no fieldId provided, use default
  if (!fieldId) fieldId = 'loginPassword';
  if (!eyeId) eyeId = 'eyeIcon';

  const pwd = document.getElementById(fieldId);
  const eye = document.getElementById(eyeId);
  if (pwd.type === 'password') {
    pwd.type = 'text';
    eye.textContent = '🙈';
  } else {
    pwd.type = 'password';
    eye.textContent = '👁️';
  }
}

function validateLoginForm() {
  const username = document.getElementById('loginEmail').value.trim();
  const phone = document.getElementById('loginPhone').value.trim();
  const password = document.getElementById('loginPassword').value;
  let isValid = true;

  // Clear error messages
  document.getElementById('emailError').textContent = '';
  document.getElementById('phoneError').textContent = '';
  document.getElementById('passwordError').textContent = '';

  // Username validation
  if (!username) {
    document.getElementById('emailError').textContent = '❌ Username is required';
    isValid = false;
  } else if (username.length < 3) {
    document.getElementById('emailError').textContent = '❌ Username must be at least 3 characters';
    isValid = false;
  }

  // Phone validation
  const phoneRegex = /^[0-9]{10}$/;
  if (!phone) {
    document.getElementById('phoneError').textContent = '❌ Phone number is required';
    isValid = false;
  } else if (!phoneRegex.test(phone)) {
    document.getElementById('phoneError').textContent = '❌ Invalid phone number (10 digits required)';
    isValid = false;
  }

  // Password validation
  if (!password) {
    document.getElementById('passwordError').textContent = '❌ Password is required';
    isValid = false;
  } else if (password.length < 6) {
    document.getElementById('passwordError').textContent = '❌ Password must be at least 6 characters';
    isValid = false;
  }

  return isValid;
}

async function handleLoginFormSubmit(event) {
  event.preventDefault();

  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  const remember = document.getElementById('rememberMe').checked;

  showNotification('🔄 Authenticating with Firebase...');

  try {
    const userCredential = await window.firebaseAuth.signInWithEmailAndPassword(email, password);
    const user = userCredential.user;

    isLoggedIn = true;
    currentUser = user.displayName || user.email.split('@')[0];
    currentUserPhone = localStorage.getItem('currentUserPhone') || '9876543210';

    // Save state
    localStorage.setItem('isLoggedIn', 'true');
    localStorage.setItem('currentUser', currentUser);
    localStorage.setItem('currentUserType', localStorage.getItem('currentUserType') || currentUserType);

    showNotification(`✅ Login successful! Welcome ${currentUser}`);
    
    updateLoginButton();
    updateUserGreeting();
    toggleLoginModal();
    
    // Welcome back!

    setTimeout(() => {
      location.reload();
    }, 2000);
  } catch (error) {
    console.error('Login Error:', error);
    showNotification(`❌ Login Failed: ${error.message}`);
    document.getElementById('emailError').textContent = 'Invalid email or password';
  }
}

// Ensure loginWithGoogle is globally available
window.loginWithGoogle = async function () {
  const provider = new firebase.auth.GoogleAuthProvider();
  try {
    const result = await window.firebaseAuth.signInWithPopup(provider);
    return result.user;
  } catch (error) {
    console.error('Google Auth Error:', error);
    throw error;
  }
};

// ==================== GOOGLE SIGN-IN ====================
async function handleGoogleSignIn() {
  try {
    showNotification('🔄 Connecting to Google...');
    
    // Detect role from either Login or Registration modal
    let selectedRole = 'buyer'; // default
    
    const loginModal = document.getElementById('loginModal');
    const registerSection = document.getElementById('register');
    
    if (loginModal && !loginModal.classList.contains('hidden')) {
      selectedRole = currentUserType || 'farmer'; 
    } else if (registerSection && !registerSection.classList.contains('hidden')) {
      const regRoleSelect = document.getElementById('regRole');
      if (regRoleSelect) selectedRole = regRoleSelect.value || 'buyer';
    }

    const user = await window.loginWithGoogle();

    if (user) {
      isLoggedIn = true;
      currentUser = user.displayName || user.email.split('@')[0];
      currentUserPhone = user.phoneNumber || 'Not provided';

      // Persist state
      localStorage.setItem('isLoggedIn', 'true');
      localStorage.setItem('currentUser', currentUser);
      localStorage.setItem('currentUserType', selectedRole);
      
      // Save minimal user data for ID card if role is farmer
      if (selectedRole === 'farmer') {
        const userData = {
          name: currentUser,
          role: selectedRole,
          village: 'Verified via Google',
          state: 'Karnataka',
          phone: currentUserPhone
        };
        localStorage.setItem('userData', JSON.stringify(userData));
        localStorage.setItem('farmerBadgeId', 'FH-G' + Math.floor(100000 + Math.random() * 900000));
      }

      showNotification(`✅ Welcome, ${currentUser}! Logged in as ${selectedRole}`);
      
      // Update UI components
      updateLoginButton();
      updateUserGreeting();
      
      // Close modal if open
      const loginModal = document.getElementById('loginModal');
      if (loginModal) loginModal.classList.add('hidden');
      
      // Go home
      showSection('home');

      // Final refresh to ensure all sections adjust to login state
      setTimeout(() => {
        location.reload();
      }, 1500);
    }
  } catch (error) {
    console.error('Google Sign-In Error:', error);
    showNotification('❌ Google Sign-In failed or was cancelled.');
  }
}


function sendSMSNotification(phone, userName) {
  // SMS notifications require a backend server (node server.js).
  // On the live Firebase Hosting site, the backend is not available,
  // so we silently skip the SMS to avoid showing errors to the user.
  console.log(`[SMS] Would send welcome SMS to ${phone} for ${userName} (backend not available on hosted site).`);
}


function updateLoginButton() {
  const btn = document.getElementById('loginBtn');
  if (isLoggedIn && btn) {
    btn.innerHTML = `👤 ${currentUser} <span style="font-size:12px;">🔴</span>`;
    btn.onclick = toggleLoginOrShowProfile;
  } else if (btn) {
    btn.innerHTML = '👤 Login';
    btn.onclick = toggleLoginModal;
  }

  // Role-based navigation visibility
  const userRole = currentUserType || 'guest';
  
  // Define which links are visible to which roles
  const permissions = {
    guest: ['navHome', 'navPrices', 'navDisease', 'navWeather'],
    buyer: ['navHome', 'navBuy', 'navPrices', 'navDisease', 'navWeather', 'navFarmers', 'navInsurance', 'navLoans', 'navSupport', 'navCommunity', 'navProfile'],
    farmer: ['navHome', 'navBuy', 'navSell', 'navPrices', 'navDisease', 'navWeather', 'navFarmers', 'navDashboard', 'navInsurance', 'navLoans', 'navSupport', 'navCommunity', 'navProfile'],
    admin: ['navHome', 'navBuy', 'navSell', 'navPrices', 'navDisease', 'navWeather', 'navFarmers', 'navDashboard', 'navInsurance', 'navLoans', 'navSupport', 'navCommunity', 'navAdminPanel', 'navProfile']
  };

  const allowedLinks = permissions[userRole === 'admin' ? 'admin' : (isLoggedIn ? userRole : 'guest')];

  // Hide all first
  document.querySelectorAll('.nav-link').forEach(link => {
    if (allowedLinks.includes(link.id)) {
      link.style.display = 'inline-block';
    } else {
      link.style.display = 'none';
    }
  });

  // Special handling for admin nav which might be persistent if not careful
  const adminNav = document.getElementById('navAdminPanel');
  if (adminNav) {
    adminNav.style.display = (userRole === 'admin') ? 'inline-block' : 'none';
  }
}

function updateUserGreeting() {
  const greetingSection = document.getElementById('userGreeting');
  const homeUsername = document.getElementById('homeUsername');
  const userTypeDisplay = document.getElementById('userType');

  if (isLoggedIn && currentUser) {
    // Show greeting
    greetingSection.classList.remove('hidden');
    homeUsername.textContent = currentUser;

    // Display user type with emoji
    let typeEmoji = '👤';
    if (currentUserType === 'farmer') typeEmoji = '👨‍🌾';
    if (currentUserType === 'buyer') typeEmoji = '🛒';
    if (currentUserType === 'admin') typeEmoji = '⚙️';

    userTypeDisplay.textContent = `${typeEmoji} Logged in as ${currentUserType.charAt(0).toUpperCase() + currentUserType.slice(1)}`;
  } else {
    // Hide greeting
    greetingSection.classList.add('hidden');
  }
}

function toggleLoginOrShowProfile() {
  if (!isLoggedIn) {
    toggleLoginModal();
  } else {
    showSection('profile');
  }
}

function populateProfileData() {
  if (!isLoggedIn) return;

  const userData = JSON.parse(localStorage.getItem('userData') || '{}');
  const userRole = currentUserType || 'User';

  // Fill in the details
  document.getElementById('displayProfileName').textContent = currentUser;
  document.getElementById('displayProfileRole').textContent = userRole.toUpperCase();
  document.getElementById('detName').textContent = currentUser;
  document.getElementById('detPhone').textContent = currentUserPhone || userData.phone || 'N/A';
  document.getElementById('detEmail').textContent = window.firebaseAuth.currentUser?.email || 'Logged in via Firebase';
  document.getElementById('detState').textContent = userData.state || 'Karnataka';
  document.getElementById('detVillage').textContent = userData.village || 'Region Not Set';

  // Set avatar emoji based on role
  let emoji = '👤';
  if (userRole === 'farmer') emoji = '👨‍🌾';
  if (userRole === 'buyer') emoji = '🛒';
  if (userRole === 'admin') emoji = '⚙️';
  document.getElementById('profileAvatarBig').textContent = emoji;
}

function showUserProfile() {
  const modal = document.createElement('div');
  modal.className = 'farmer-modal';
  modal.id = 'profileModal';
  
  // Try to get detailed user data from localStorage
  const userData = JSON.parse(localStorage.getItem('userData') || '{}');
  const role = currentUserType || 'User';
  const roleEmoji = role === 'farmer' ? '👨‍🌾' : (role === 'buyer' ? '🛒' : '⚙️');

  modal.innerHTML = `
    <div class="modal-box glass-effect" style="max-width: 400px; padding: 25px; border-radius: 20px; border: 1px solid rgba(255,255,255,0.2); backdrop-filter: blur(10px);">
      <button class="close-btn" onclick="this.closest('.farmer-modal').remove()" style="top: 15px; right: 15px; font-size: 1.2rem;">✕</button>
      
      <div style="text-align: center; margin-bottom: 20px;">
        <div style="font-size: 3.5rem; margin-bottom: 10px;">${roleEmoji}</div>
        <h2 style="margin: 0; color: #1b5e20;">${currentUser}</h2>
        <span style="background: rgba(46, 125, 50, 0.1); color: #2e7d32; padding: 4px 12px; border-radius: 20px; font-size: 0.8rem; font-weight: bold; border: 1px solid rgba(46, 125, 50, 0.2); display: inline-block; margin-top: 8px;">
          ${role.toUpperCase()}
        </span>
      </div>

      <div class="profile-details" style="background: rgba(255,255,255,0.5); border-radius: 12px; padding: 15px; margin-bottom: 20px;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 10px; border-bottom: 1px solid rgba(0,0,0,0.05); padding-bottom: 5px;">
          <span style="color: #666;">📧 Email</span>
          <span style="font-weight: 600;">${window.firebaseAuth.currentUser?.email || 'N/A'}</span>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 10px; border-bottom: 1px solid rgba(0,0,0,0.05); padding-bottom: 5px;">
          <span style="color: #666;">📱 Phone</span>
          <span style="font-weight: 600;">${currentUserPhone || userData.phone || '9876543210'}</span>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 10px; border-bottom: 1px solid rgba(0,0,0,0.05); padding-bottom: 5px;">
          <span style="color: #666;">📍 Location</span>
          <span style="font-weight: 600;">${userData.village || 'Karnataka'}, ${userData.state || 'India'}</span>
        </div>
        <div style="display: flex; justify-content: space-between;">
          <span style="color: #666;">🗓️ Joined</span>
          <span style="font-weight: 600;">March 2026</span>
        </div>
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
        <button class="btn btn-primary" style="background: #1565c0; border: none; padding: 10px;" onclick="showNotification('🔒 Settings coming soon!')">
          ⚙️ Settings
        </button>
        <button class="btn btn-primary" style="background: #2e7d32; border: none; padding: 10px;" onclick="toggleIdCardModal(); document.getElementById('profileModal').remove();">
          🆔 ID Card
        </button>
        <button class="btn btn-secondary" style="grid-column: 1 / -1; padding: 10px; border-radius: 8px;" onclick="handleLogout()">
          🏃 Logout
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
}

function handleLogout() {
  isLoggedIn = false;
  currentUser = null;
  currentUserPhone = null;
  currentUserType = null;

  // Clear localStorage
  localStorage.removeItem('isLoggedIn');
  localStorage.removeItem('currentUser');
  localStorage.removeItem('currentUserPhone');
  localStorage.removeItem('currentUserType');

  // Reset header button
  const btn = document.getElementById('loginBtn');
  if (btn) {
    btn.innerHTML = `👤 Login`;
    btn.onclick = toggleLoginModal;
  }

  // Hide user greeting
  const greetingSection = document.getElementById('userGreeting');
  if (greetingSection) {
    greetingSection.classList.add('hidden');
  }

  showNotification(`🚪 Logged out successfully!`);
  document.querySelectorAll('.farmer-modal').forEach(m => m.remove());
  location.reload();
}

function handleForgotPassword() {
  if (!isLoggedIn) {
    showNotification('❌ You must be logged in to reset password');
    return;
  }

  // Hide login modal and show forgot password modal
  toggleLoginModal();

  // Populate username in forgot password form
  document.getElementById('resetUsername').value = currentUser;

  // Clear error messages
  document.getElementById('newPasswordError').textContent = '';
  document.getElementById('confirmPasswordError').textContent = '';

  // Clear password fields
  document.getElementById('resetNewPassword').value = '';
  document.getElementById('resetConfirmPassword').value = '';

  // Show forgot password modal
  const modal = document.getElementById('forgotPasswordModal');
  modal.classList.remove('hidden');
}

function handleResetPassword(event) {
  event.preventDefault();

  const newPassword = document.getElementById('resetNewPassword').value;
  const confirmPassword = document.getElementById('resetConfirmPassword').value;

  // Clear error messages
  document.getElementById('newPasswordError').textContent = '';
  document.getElementById('confirmPasswordError').textContent = '';

  let isValid = true;

  // Validate new password
  if (!newPassword) {
    document.getElementById('newPasswordError').textContent = '❌ New password is required';
    isValid = false;
  } else if (newPassword.length < 6) {
    document.getElementById('newPasswordError').textContent = '❌ Password must be at least 6 characters';
    isValid = false;
  }

  // Validate confirm password
  if (!confirmPassword) {
    document.getElementById('confirmPasswordError').textContent = '❌ Please confirm your password';
    isValid = false;
  } else if (newPassword !== confirmPassword) {
    document.getElementById('confirmPasswordError').textContent = '❌ Passwords do not match';
    isValid = false;
  }

  if (!isValid) return;

  // Password reset successful
  showNotification(`✅ Password reset successful for ${currentUser}!`);

  // Close modal and redirect to login
  closeForgotPasswordModal();
  setTimeout(() => {
    location.reload();
  }, 1500);
}

function closeForgotPasswordModal() {
  const modal = document.getElementById('forgotPasswordModal');
  modal.classList.add('hidden');
}

function handleCreateAccount() {
  toggleLoginModal();
  showSection('register');
}

function closeRegistrationModal() {
  showSection('home');
}

function toggleFarmerFields() {
  const role = document.getElementById('regRole').value;
  const fields = document.getElementById('farmerFields');
  if (fields) fields.style.display = role === 'farmer' ? 'block' : 'none';
}

async function handleRegistrationSubmit(event) {
  event.preventDefault();

  const name = document.getElementById('regName').value.trim();
  const phone = document.getElementById('regPhone').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPassword').value;
  const role = document.getElementById('regRole').value;
  const state = document.getElementById('regState').value;
  const village = document.getElementById('regVillage')?.value || '';
  const land = document.getElementById('regLand')?.value || '';

  showNotification('🚀 Creating account on Firebase...');

  try {
    const userCredential = await window.firebaseAuth.createUserWithEmailAndPassword(email, password);
    const user = userCredential.user;
    
    // Update profile with name
    await user.updateProfile({ displayName: name });

    isLoggedIn = true;
    currentUser = name;
    currentUserType = role;
    currentUserPhone = phone;

    localStorage.setItem('isLoggedIn', 'true');
    localStorage.setItem('currentUser', name);
    localStorage.setItem('currentUserType', role);
    localStorage.setItem('currentUserPhone', phone);
    
    // Save details
    const userData = { name, phone, email, role, state, village, land };
    localStorage.setItem('userData', JSON.stringify(userData));

    showNotification(`✅ Account created successfully! Welcome ${name}!`);
    showSection('home');

    setTimeout(() => {
      location.reload();
    }, 4000);
  } catch (error) {
    console.error('Registration Error:', error);
    showNotification(`❌ Registration Failed: ${error.message}`);
  }
}

// Product Image Preview Logic
let selectedProductImages = [];

function previewProductImages(event) {
  const container = document.getElementById('imagePreviewContainer');
  const files = Array.from(event.target.files);
  
  files.forEach(file => {
    if (selectedProductImages.length >= 5) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
      const div = document.createElement('div');
      div.className = 'preview-item';
      div.innerHTML = `
        <img src="${e.target.result}" alt="Preview">
        <button type="button" class="preview-remove" onclick="removePreviewImage(this, '${file.name}')">✕</button>
      `;
      container.appendChild(div);
      selectedProductImages.push(file);
    };
    reader.readAsDataURL(file);
  });
}

function removePreviewImage(btn, fileName) {
  btn.parentElement.remove();
  selectedProductImages = selectedProductImages.filter(f => f.name !== fileName);
}

function toggleRegister() {
  alert('📧 Registration form coming soon!');
}

// ==================== CART FUNCTIONS ====================
function addToCart(productName, price) {
  const item = {
    id: Math.random(),
    name: productName,
    price: price,
    quantity: 1
  };
  cart.push(item);
  updateCartCount();
  showNotification(`✅ ${productName} added to cart!`);
}

function updateCartCount() {
  const cartCount = document.querySelector('.cart-count');
  if (cartCount) {
    cartCount.textContent = cart.length;
  }
}

function updateCartDisplay() {
  const cartItemsDiv = document.getElementById('cartItems');

  if (cart.length === 0) {
    cartItemsDiv.innerHTML = '<p style="text-align: center; color: #757575;">Your cart is empty</p>';
    document.getElementById('subtotal').textContent = '₹0';
    document.getElementById('total').textContent = '₹0';
    return;
  }

  let html = '';
  let subtotal = 0;

  cart.forEach(item => {
    const itemTotal = item.price * item.quantity;
    subtotal += itemTotal;
    html += `
      <div class="cart-item">
        <div class="cart-item-img">${item.name[0]}</div>
        <div class="cart-item-info">
          <p><strong>${item.name}</strong></p>
          <p class="cart-item-price">₹${item.price}</p>
          <p>Qty: ${item.quantity}</p>
        </div>
        <button class="cart-remove" onclick="removeFromCart(${item.id})">Remove</button>
      </div>
    `;
  });

  cartItemsDiv.innerHTML = html;
  document.getElementById('subtotal').textContent = '₹' + subtotal;
  document.getElementById('total').textContent = '₹' + (subtotal + 50); // 50 delivery charge
}

function removeFromCart(itemId) {
  cart = cart.filter(item => item.id !== itemId);
  updateCartCount();
  updateCartDisplay();
  showNotification('✅ Item removed from cart');
}

function showCart() {
  toggleCart();
}

// ==================== BUY PAGE FUNCTIONS ====================
function applyFilters() {
  // Implementation for filter functionality
  showNotification('✅ Filters applied');
}

function clearFilters() {
  document.querySelectorAll('.filter-group input').forEach(input => {
    if (input.type === 'checkbox') input.checked = false;
  });
  showNotification('✅ Filters cleared');
}

function sortProducts() {
  showNotification('✅ Products sorted');
}

// ==================== SELL PAGE FUNCTIONS ====================
async function submitCropListing(event) {
  event.preventDefault();
  const formData = new FormData(event.target);
  const data = {
    name: formData.get('cropName'),
    price: parseFloat(formData.get('cropPrice')),
    quantity: parseFloat(formData.get('cropQuantity')),
    unit: formData.get('cropUnit'),
    category: formData.get('cropCategory'),
    farmingMethod: formData.get('farmingMethod'),
    seller: currentUser || 'Anonymous Farmer',
    sellerId: currentUser?.uid || null,
    location: formData.get('cropLocation'),
    description: formData.get('cropDescription'),
    season: formData.get('cropSeason')
  };

  try {
    const baseUrl = getApiBaseUrl();
    const response = await fetch(`${baseUrl}/api/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-role': currentUserType || 'farmer'
      },
      body: JSON.stringify(data)
    });

    if (!response.ok) throw new Error('Failed to save crop listing to database');

    const savedProduct = await response.json();
    if (typeof products !== 'undefined') products.unshift(savedProduct);
    
    showNotification(`✅ Success! Your ${data.name} listing is now live in the marketplace.`);
    if (typeof renderMarketplace === 'function') renderMarketplace();
    event.target.reset();
  } catch (err) {
    console.error('Crop listing error:', err);
    showNotification('❌ Failed to post listing. Please check your connection.');
  }
}

// ==================== MARKET PRICES PAGE ====================
function filterPrices() {
  const searchTerm = document.getElementById('cropSearch').value;
  console.log('Finding prices for:', searchTerm);
}

function filterByState() {
  showNotification('✅ Prices filtered by state');
}

// ==================== WEATHER PAGE ====================
// Weather data is already in HTML

// ==================== EQUIPMENT PAGE ====================
function bookEquipment(event) {
  event.preventDefault();
  showNotification('✅ Equipment booked! Check availability in your area.');
  event.target.reset();
}

function selectEquipment(equipmentType) {
  showNotification(`✅ ${equipmentType} selected. Proceed to booking.`);
}

// ==================== LOANS PAGE ====================
function applyScheme(schemeName) {
  showNotification(`✅ Checking eligibility for ${schemeName}...`);
}

function applyLoan(loanType) {
  showNotification(`✅ Loan application form for ${loanType} Loan opened.`);
}

function calculateEMI() {
  const loanAmount = parseFloat(document.getElementById('loanAmount').value) || 0;
  const interestRate = parseFloat(document.getElementById('interestRate').value) || 0;
  const duration = parseFloat(document.getElementById('duration').value) || 0;

  if (loanAmount === 0 || interestRate === 0 || duration === 0) {
    return;
  }

  const monthlyRate = interestRate / 12 / 100;
  const months = duration * 12;

  const emi = (loanAmount * monthlyRate * Math.pow(1 + monthlyRate, months)) /
    (Math.pow(1 + monthlyRate, months) - 1);

  const totalAmount = emi * months;
  const totalInterest = totalAmount - loanAmount;

  const resultDiv = document.getElementById('emiResult');
  resultDiv.innerHTML = `
    <p><strong>Monthly EMI: ₹${emi.toFixed(2)}</strong></p>
    <p>Total Amount Payable: ₹${totalAmount.toFixed(2)}</p>
    <p>Total Interest: ₹${totalInterest.toFixed(2)}</p>
  `;
}

function submitLoanApplication(event) {
  event.preventDefault();
  showNotification('✅ Loan application submitted! We will contact you within 2-3 business days.');
  event.target.reset();
}

// ==================== INSURANCE APPLICATION ====================
function submitInsuranceApplication(event) {
  event.preventDefault();

  // Get form values
  const fullName = document.getElementById('insFullName').value;
  const phone = document.getElementById('insPhone').value;
  const scheme = document.getElementById('insScheme').value;

  // Validate form
  if (!fullName || !phone || !scheme) {
    showNotification('❌ Please fill all required fields');
    return;
  }

  // Show success message with details
  const message = `✅ Insurance Application Submitted!\n\nApplicant: ${fullName}\nScheme: ${scheme}\nPhone: ${phone}\n\nWe will verify your details and contact you within 3-5 business days.`;
  showNotification(message);

  // Reset form
  event.target.reset();
}


// ==================== PROFIT CALCULATOR PAGE ====================
function calculateProfit() {
  const cropType = document.getElementById('cropType').value;
  const landSize = parseFloat(document.getElementById('landSize').value) || 0;
  const investment = parseFloat(document.getElementById('totalInvestment').value) || 0;
  const expectedYield = parseFloat(document.getElementById('expectedYield').value) || 0;
  const marketPrice = parseFloat(document.getElementById('marketPrice').value) || 0;

  if (!cropType || landSize === 0 || investment === 0 || expectedYield === 0 || marketPrice === 0) {
    return;
  }

  // Calculate values
  const revenue = expectedYield * marketPrice;
  const profit = revenue - investment;
  const profitMargin = (profit / revenue) * 100;
  const roi = (profit / investment) * 100;

  // Update display
  document.getElementById('investmentDisplay').textContent = '₹' + investment.toLocaleString();
  document.getElementById('yieldDisplay').textContent = expectedYield.toLocaleString() + ' kg';
  document.getElementById('revenueDisplay').textContent = '₹' + revenue.toLocaleString();
  document.getElementById('profitDisplay').textContent = '₹' + profit.toLocaleString();

  // Profit margin
  const profitMarginText = document.getElementById('profitMarginText');
  profitMarginText.textContent = `Your expected profit margin is ${profitMargin.toFixed(2)}% with ROI of ${roi.toFixed(2)}%`;

  const progressBar = document.getElementById('profitMarginBar');
  progressBar.style.width = Math.min(profitMargin * 2, 100) + '%';
  progressBar.textContent = profitMargin.toFixed(1) + '%';

  // Show results
  document.querySelector('.calculator-results').classList.add('active');

  // Compare data
  document.getElementById('compLandSize').textContent = landSize;
  document.getElementById('compInvestment').textContent = investment.toLocaleString();
}

// ==================== CHAT SUPPORT ====================
async function sendMessage(message) {
  if (!message || !message.trim()) return;

  const chatWindow = document.getElementById('chatWindow');

  // Clear input
  document.getElementById('chatInput').value = '';

  // Add user message
  const userMsg = document.createElement('div');
  userMsg.className = 'chat-message user';
  userMsg.innerHTML = `<div class="message-content"><p>${message}</p></div>`;
  chatWindow.appendChild(userMsg);

  // Add bot typing placeholder
  const botMsg = document.createElement('div');
  botMsg.className = 'chat-message bot';
  botMsg.innerHTML = `<div class="message-avatar">🤖</div><div class="message-content"><p>Typing…</p></div>`;
  chatWindow.appendChild(botMsg);
  chatWindow.scrollTop = chatWindow.scrollHeight;

  // If user chose offline mode, use local responder
  const useLocal = document.getElementById('useLocalAI')?.checked;
  if (useLocal) {
    const reply = localAiRespond(message);
    botMsg.innerHTML = `<div class="message-avatar">🤖</div><div class="message-content"><p>${reply}</p></div>`;
    chatWindow.scrollTop = chatWindow.scrollHeight;
    return;
  }

  // otherwise try server, fallback to local on failure
  try {
    const resp = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message })
    });

    if (!resp.ok) {
      // fallback to local
      const reply = localAiRespond(message);
      botMsg.innerHTML = `<div class="message-avatar">🤖</div><div class="message-content"><p>${reply}</p></div>`;
      chatWindow.scrollTop = chatWindow.scrollHeight;
      return;
    }

    const data = await resp.json();
    const reply = data.reply || data.error || 'Sorry, I could not get an answer.';
    botMsg.innerHTML = `<div class="message-avatar">🤖</div><div class="message-content"><p>${reply}</p></div>`;
  } catch (err) {
    console.warn('Server unavailable, using local AI fallback:', err);
    const reply = localAiRespond(message);
    botMsg.innerHTML = `<div class="message-avatar">🤖</div><div class="message-content"><p>${reply}</p></div>`;
  }

  chatWindow.scrollTop = chatWindow.scrollHeight;
}

// ==================== Local (client-side) rule-based AI fallback ====================
function localAiRespond(message) {
  const m = message.trim().toLowerCase();

  // quick keyword patterns
  if (/hi|hello|namaste|hey/.test(m)) {
    return '👋 Hello! I am FarmerHub offline assistant. Ask me about crop care, pests, fertilizers, or market prices.';
  }

  if (m.includes('yellow') || m.includes('yellowing') || m.includes('leaves turning yellow')) {
    return '🌾 Yellow leaves often mean nutrient deficiency (nitrogen or iron) or overwatering. Suggest: perform a soil test, apply balanced NPK, and avoid waterlogging.';
  }

  if (m.includes('cotton')) {
    return '🐛 For cotton pests: consider Spinosad (organic) or Cypermethrin. Apply during early morning/evening and follow label dosage. Use pheromone traps for monitoring.';
  }

  if (m.includes('tomato')) {
    return '🍅 Tomato market rates vary by state. Check your local mandi for exact price; you can also list produce on FarmerHub to reach buyers.';
  }

  if (m.includes('wheat') || m.includes('sowing')) {
    return '🌾 Wheat sowing is typically Oct-Nov in North India; optimal temp 20-25°C. Use certified seeds and proper spacing.';
  }

  if (m.includes('price') || m.includes('rate')) {
    return '💹 Market rates change daily. Provide your crop and location for a more specific estimate or check the Market Prices section.';
  }

  if (m.includes('disease') || m.includes('pest')) {
    return '🩺 Describe the symptoms (spots, yellowing, wilting, insects) and I will suggest likely causes and treatments.';
  }

  if (m.includes('thanks') || m.includes('thank')) {
    return '🙂 You are welcome! Happy to help.';
  }

  // try to provide a generic helpful answer by searching local data
  // search products or farmers list if relevant
  try {
    const prod = (typeof products !== 'undefined') ? products.find(p => m.includes(p.name.toLowerCase().split(' ')[0])) : null;
    if (prod) return `Product: ${prod.name} — Price: ₹${prod.price} per ${prod.unit || 'unit'}, Rating: ${prod.rating || 'N/A'}`;
  } catch (e) {
    // ignore
  }

  // fallback generic response
  return '🤖 I can help with crop care, pest control, fertilizers, and markets. Please give more details about the crop, symptoms, or location.';
}

function handleChatInput(event) {
  if (event.key === 'Enter') {
    const message = document.getElementById('chatInput').value;
    sendMessage(message);
  }
}

function voiceChatInput() {
  alert('🎤 Voice input coming soon! You can already use the voice button in the header.');
}

// ==================== AI DISEASE DETECTION ====================
function analyzeDisease(event) {
  event.preventDefault();

  const cropName = document.getElementById('diseaseCrop').value;
  const symptoms = document.getElementById('symptoms').value;

  // Simulate AI analysis
  const diseases = {
    'Rice': {
      name: 'Leaf Blast',
      description: 'Fungal disease causing diamond-shaped lesions on rice leaves.',
      treatment: ['Spray with Carbendazim fungicide', 'Apply Tricyclazole (0.6%)', 'Use resistant varieties', 'Improve field drainage'],
      prevention: ['Remove infected plants immediately', 'Avoid excess nitrogen', 'Use certified seeds', 'Maintain proper spacing'],
      confidence: 94
    },
    'Tomato': {
      name: 'Early Blight',
      description: 'Fungal disease causing brown spots on leaves and stems.',
      treatment: ['Apply Chlorothalonil', 'Use Mancozeb spray', 'Remove infected leaves', 'Increase air circulation'],
      prevention: ['Mulch the soil', 'Stake plants for air flow', 'Water at base only', 'Rotate crops yearly'],
      confidence: 87
    },
    'Cotton': {
      name: 'Armyworm Infestation',
      description: 'Insect pest that feeds on cotton bolls and leaves.',
      treatment: ['Use Spinosad (organic)', 'Apply Cypermethrin', 'Hand-pick affected parts', 'Use pheromone traps'],
      prevention: ['Plant trap crops nearby', 'Encourage natural predators', 'Regular monitoring', 'Rotate crops'],
      confidence: 91
    }
  };

  const disease = diseases[cropName] || diseases['Rice'];

  // Display results
  document.getElementById('diseaseName').textContent = disease.name;
  document.getElementById('diseaseDescription').textContent = disease.description;
  document.getElementById('confidenceScore').textContent = disease.confidence + '% Confidence';
  document.getElementById('confidenceScore').style.background = disease.confidence > 90 ? '#4caf50' : '#ff9800';

  let treatmentHTML = '';
  disease.treatment.forEach(t => treatmentHTML += `<li>✅ ${t}</li>`);
  document.getElementById('treatmentList').innerHTML = treatmentHTML;

  let preventionHTML = '';
  disease.prevention.forEach(p => preventionHTML += `<li>🛡️ ${p}</li>`);
  document.getElementById('preventionList').innerHTML = preventionHTML;

  // Recommend products
  const productsRecom = {
    'Leaf Blast': ['Carbendazim 50% WP', 'Tricyclazole 75% WP', 'Neem Oil Spray'],
    'Early Blight': ['Chlorothalonil 75% WP', 'Mancozeb 75% WP', 'Organic Fungicide'],
    'Armyworm Infestation': ['Spinosad 2.4% SC', 'Neem-based Pesticide', 'Pheromone Trap']
  };

  const prods = productsRecom[disease.name] || ['NPK Fertilizer', 'Neem Oil', 'Organic Pesticide'];
  let productsHTML = '';
  prods.forEach(p => {
    productsHTML += `<div style="background: #c8e6c9; padding: 12px; border-radius: 8px; text-align: center;">
      <p style="margin: 0; font-weight: 600;">${p}</p>
      <button class="btn btn-small" onclick="addToCart('${p}', 250)" style="margin-top: 8px;">Add to Cart</button>
    </div>`;
  });
  document.getElementById('productsRecommended').innerHTML = productsHTML;

  document.getElementById('diseaseResults').style.display = 'block';
  showNotification('🔬 Disease analyzed! Check results below.');
}

// ==================== CROP INSURANCE ====================
function buyInsurance(planName) {
  showNotification(`✅ ${planName} insurance plan selected. Proceeding to payment...`);
}

function calculatePremium() {
  const crop = document.getElementById('insurCrop').value;
  const land = parseFloat(document.getElementById('insurLand').value) || 0;
  const type = parseFloat(document.getElementById('insurType').value) || 0;
  const productivity = parseFloat(document.getElementById('productivity').value) || 5000;

  if (!crop || land === 0 || type === 0) {
    return;
  }

  // Simple calculation
  const sumInsured = (productivity * land * 25) / 100; // 25 paisa per kg
  const userPremium = (sumInsured * type) / 100;
  const govtSubsidy = userPremium * 1.5;
  const totalPremium = userPremium + govtSubsidy;

  const resultDiv = document.getElementById('premiumResult');
  resultDiv.style.display = 'block';
  document.getElementById('premiumAmount').textContent = '₹' + Math.round(userPremium).toLocaleString();
}

// ==================== ADVANCED ANALYTICS ====================
function updateAnalytics() {
  showNotification('📊 Analytics updated!');
}

function exportAnalytics() {
  showNotification('📥 Report exported as PDF');
}

// ==================== FARMERS PAGE FUNCTIONS ====================
function loadFarmers() {
  const container = document.getElementById('farmersList');
  if (!container) return;
  container.innerHTML = '';

  farmers.forEach(f => {
    const card = document.createElement('div');
    card.className = 'farmer-card';
    const locationText = f.location ? f.location.text :
      `${f.identity.village}, ${f.identity.district}`;
    const ratingAvg = f.ratings ? f.ratings.avg : 0;
    const ratingCount = f.ratings ? f.ratings.count : 0;
    const farmingMethod = f.overview ? f.overview.farmingMethod : '';
    const majorCrops = f.overview ? f.overview.majorCrops.join(', ') : '';
    card.innerHTML = `
      <div class="farmer-top">
        <div class="farmer-avatar">
          ${f.imageUrl ? `<img src="${f.imageUrl}" alt="${f.name}">` : f.image}
        </div>
        <div>
          <div class="farmer-name">${f.name} ${f.identity.verified ? '✅' : ''}</div>
          <div class="farmer-meta">${locationText}</div>
          <div class="farmer-meta">⭐ ${ratingAvg} (${ratingCount})</div>
        </div>
      </div>
      <p class="farmer-bio">${f.overview ? farmingMethod : ''}</p>
      <p class="farmer-meta">Crops: ${majorCrops}</p>
      <div style="display:flex; gap:8px; margin-top:10px;">
        <button class="btn btn-small btn-primary" onclick="showFarmerDetails(${f.id})">View Details</button>
        <button class="btn btn-small" onclick="openContactRequest('${f.name}')">Contact</button>
      </div>
    `;
    container.appendChild(card);
  });
}

function showFarmerDetails(id) {
  const f = farmers.find(x => x.id === id);
  if (!f) return;

  const modal = document.createElement('div');
  modal.className = 'farmer-modal';
  const locText = f.location?.text || `${f.identity.village}, ${f.identity.district}, ${f.identity.state}`;
  const mapUrl = `https://www.google.com/maps?q=${encodeURIComponent(locText)}&output=embed`;

  // build slides
  const slides = [];
  slides.push(`
    <div class="slide">
      <h3>👤 Farmer Identity</h3>
      <p><strong>Name:</strong> ${f.name}</p>
      <p><strong>Location:</strong> ${locText}</p>
      <p><strong>Experience:</strong> ${f.identity.yearsExperience} years</p>
      <p><strong>Type:</strong> ${f.identity.farmingType}</p>
    </div>
  `);
  slides.push(`
    <div class="slide">
      <h3>🌱 Farm Overview</h3>
      <p><strong>Land Size:</strong> ${f.overview.totalLand}</p>
      <p><strong>Crops:</strong> ${f.overview.majorCrops.join(', ')}</p>
      <p><strong>Method:</strong> ${f.overview.farmingMethod}</p>
      <p><strong>Water:</strong> ${f.overview.waterSource}</p>
      <p><strong>Seasonal:</strong> ${f.overview.seasonalAvailability}</p>
    </div>
  `);
  slides.push(`
    <div class="slide">
      <h3>🛒 Products</h3>
      ${f.products.map(p => `
        <div style="margin-bottom:12px;">
          <strong>${p.name}</strong> (${p.category}) - ₹${p.price}/${p.unit}, ${p.qty} available, Grade ${p.grade}
        </div>
      `).join('')}
    </div>
  `);
  slides.push(`
    <div class="slide">
      <h3>📍 Location & Delivery</h3>
      <iframe src="${mapUrl}" width="100%" height="200" style="border:0;"></iframe>
      <p>${locText}</p>
      <p><strong>Delivery:</strong> ${f.delivery.homeDelivery ? 'Home' : ''}${f.delivery.homeDelivery && f.delivery.pickup ? ', ' : ''}${f.delivery.pickup ? 'Pickup' : ''}</p>
      <p><strong>Radius:</strong> ${f.delivery.deliveryRadiusKm} km</p>
    </div>
  `);
  slides.push(`
    <div class="slide">
      <h3>🏆 Trust & Ratings</h3>
      <p><strong>Avg Rating:</strong> ${f.ratings.avg} / 5 (${f.ratings.count})</p>
      <p><strong>Orders:</strong> ${f.trust.successfulOrders}</p>
      <p><strong>Repeat buyers:</strong> ${f.trust.repeatBuyersPercent}%</p>
      <p><strong>Joined:</strong> ${f.trust.joinedYear}</p>
    </div>
  `);

  let slidesHtml = slides.join('');

  modal.innerHTML = `
    <div class="modal-box detail-slider-modal">
      <button class="close-btn" onclick="this.closest('.farmer-modal').remove()">✕</button>
      <div class="slider-header" style="text-align:center; margin-bottom:10px;">
        <div class="farmer-avatar" style="margin:auto; width:80px; height:80px;">
          ${f.imageUrl ? `<img src="${f.imageUrl}" alt="${f.name}">` : f.image}
        </div>
        <h2>${f.name} ${f.identity.verified ? '✅' : ''}</h2>
      </div>
      <div class="slider-container">
        ${slidesHtml}
      </div>
      <div class="slider-controls" style="text-align:center; margin-top:10px;">
        <button class="btn btn-small" id="prevSlideBtn">◀ Prev</button>
        <button class="btn btn-small" id="nextSlideBtn">Next ▶</button>
      </div>
    </div>
    <script>
      (function(){
        const slider = document.querySelector('.farmer-modal .slider-container');
        const slides = slider.querySelectorAll('.slide');
        let current = 0;
        function updateButtons(){
          document.getElementById('prevSlideBtn').disabled = current === 0;
          document.getElementById('nextSlideBtn').disabled = current === slides.length -1;
        }
        // scroll to current
        function goTo(i){
          current = i;
          slider.scrollTo({left: slider.clientWidth * current, behavior:'smooth'});
          updateButtons();
        }
        updateButtons();
        document.getElementById('prevSlideBtn').onclick = ()=>{ if(current>0) goTo(current-1); };
        document.getElementById('nextSlideBtn').onclick = ()=>{ if(current<slides.length-1) goTo(current+1); };
        // when user manually scrolls update current index
        slider.addEventListener('scroll', ()=>{
          const idx = Math.round(slider.scrollLeft / slider.clientWidth);
          if(idx !== current){ current = idx; updateButtons(); }
        });
      })();
    </script>
  `;

  document.body.appendChild(modal);
}

function openContactRequest(farmerName) {
  const reqModal = document.createElement('div');
  reqModal.className = 'farmer-modal';
  reqModal.innerHTML = `
    <div class="modal-box">
      <button class="close-btn" onclick="this.closest('.farmer-modal').remove()">✕</button>
      <h2>Contact ${farmerName}</h2>
      <form onsubmit="sendContactRequest(event, '${farmerName}')">
        <div class="form-group">
          <label>Your Name</label>
          <input type="text" required>
        </div>
        <div class="form-group">
          <label>Your Email or Phone</label>
          <input type="text" required>
        </div>
        <div class="form-group">
          <label>Message</label>
          <textarea rows="4" required></textarea>
        </div>
        <button type="submit" class="btn btn-primary">Send Request</button>
      </form>
    </div>
  `;
  document.body.appendChild(reqModal);
}

function sendContactRequest(event, farmerName) {
  event.preventDefault();
  showNotification(`📩 Request sent to ${farmerName}! They will contact you soon.`);
  event.target.closest('.farmer-modal').remove();
}

// ==================== COMMUNITY FORUM ====================
function toggleNewPost() {
  const form = document.getElementById('newPostForm');
  form.style.display = form.style.display === 'none' ? 'block' : 'none';
}

function createPost(event) {
  event.preventDefault();
  showNotification('✅ Your post published successfully! Other farmers will see it now.');
  event.target.reset();
  toggleNewPost();
}

// ==================== VIDEO TUTORIALS ====================
function filterVideos() {
  const search = document.getElementById('videoSearch').value.toLowerCase();
  const category = document.getElementById('videoCategory').value;
  showNotification('🎥 Videos filtered');
}

function playVideo(videoName) {
  alert(`▶️ Playing: ${videoName}\n\nVideo player would open in full screen. This is a demo version.`);
}

// ==================== CHECKOUT FUNCTIONS ====================
function goToCheckout() {
  if (cart.length === 0) {
    showNotification('❌ Your cart is empty. Add items before checkout.');
    return;
  }

  // Close cart modal
  toggleCart();

  // Populate checkout summary with cart items
  updateCheckoutDisplay();

  // Show checkout page
  showSection('checkout');
}

function updateCheckoutDisplay() {
  let html = '';
  let subtotal = 0;

  cart.forEach(item => {
    const itemTotal = item.price * item.quantity;
    subtotal += itemTotal;
    html += `
      <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e0e0e0;">
        <span>${item.name} (x${item.quantity})</span>
        <span>₹${itemTotal}</span>
      </div>
    `;
  });

  document.getElementById('checkoutItems').innerHTML = html;
  document.getElementById('checkoutSubtotal').textContent = '₹' + subtotal;

  // Calculate delivery charge based on selection
  const deliveryOption = document.querySelector('input[name="delivery"]:checked');
  const deliveryCharge = (deliveryOption && deliveryOption.value === 'express') ? 99 : 0;

  document.getElementById('checkoutDelivery').textContent = deliveryCharge === 0 ? 'Free' : '₹' + deliveryCharge;

  // Calculate tax (5% GST)
  const tax = Math.round(subtotal * 0.05);
  document.getElementById('checkoutTax').textContent = '₹' + tax;

  // Calculate total
  const total = subtotal + deliveryCharge + tax;
  document.getElementById('checkoutTotal').textContent = '₹' + total;
}

function proceedToPayment() {
  // Validate form fields
  const firstName = document.getElementById('firstName').value.trim();
  const lastName = document.getElementById('lastName').value.trim();
  const phone = document.getElementById('phone').value.trim();
  const email = document.getElementById('email').value.trim();
  const address = document.getElementById('address').value.trim();
  const city = document.getElementById('city').value.trim();
  const pincode = document.getElementById('pincode').value.trim();
  const state = document.getElementById('state').value.trim();
  const country = document.getElementById('country').value.trim();

  if (!firstName || !lastName || !phone || !email || !address || !city || !pincode || !state || !country) {
    showNotification('❌ Please fill all delivery address fields');
    return;
  }

  // Validate phone (10 digits)
  if (!/^\d{10}$/.test(phone)) {
    showNotification('❌ Please enter a valid 10-digit phone number');
    return;
  }

  // Validate pincode (6 digits)
  if (!/^\d{6}$/.test(pincode)) {
    showNotification('❌ Please enter a valid 6-digit pincode');
    return;
  }

  // Validate email
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showNotification('❌ Please enter a valid email address');
    return;
  }

  // Get selected payment method
  const paymentMethod = document.querySelector('input[name="payment"]:checked').value;

  // Handle Razorpay payment
  if (paymentMethod === 'razorpay') {
    proceedToPaymentWithRazorpay(firstName, lastName, phone, email, address, city, pincode, state, country);
    return;
  }

  const deliveryMethod = document.querySelector('input[name="delivery"]:checked').value;

  // Calculate totals
  let subtotal = 0;
  cart.forEach(item => {
    subtotal += item.price * item.quantity;
  });

  const deliveryCharge = deliveryMethod === 'express' ? 99 : 0;
  const tax = Math.round(subtotal * 0.05);
  const total = subtotal + deliveryCharge + tax;

  // Generate order ID
  const orderId = 'ORD-' + Math.random().toString(36).substr(2, 9).toUpperCase();
  const orderDate = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  // Store order data
  window.currentOrder = {
    orderId: orderId,
    orderDate: orderDate,
    firstName: firstName,
    lastName: lastName,
    phone: phone,
    email: email,
    address: address,
    city: city,
    pincode: pincode,
    state: state,
    country: country,
    deliveryMethod: deliveryMethod === 'express' ? 'Express (1-2 days)' : 'Standard (3-5 days)',
    paymentMethod: paymentMethod.toUpperCase() === 'COD' ? 'Cash on Delivery' : paymentMethod.toUpperCase() === 'CARD' ? 'Credit/Debit Card' : 'UPI / Mobile Wallet',
    items: JSON.parse(JSON.stringify(cart)),
    subtotal: subtotal,
    delivery: deliveryCharge,
    tax: tax,
    total: total
  };

  // Save to MongoDB
  saveOrderToMongoDB(window.currentOrder);

  // Send order email
  sendResendEmail(
    email,
    `Order Confirmed - ${orderId}`,
    `Dear ${firstName},\n\nYour order ${orderId} has been confirmed!\n\nTotal: ₹${total}\n\nThank you for shopping at FarmerHub!\n\nBest Regards,\nFarmerHub Team`
  );

  // Populate confirmation page
  displayOrderConfirmation();

  // Navigate to confirmation page
  showSection('confirmation');

  // Clear cart for next purchase
  cart = [];
  updateCartCount();

  showNotification('✅ Order placed successfully!');
}

function proceedToPaymentWithRazorpay(firstName, lastName, phone, email, address, city, pincode, state, country) {
  const deliveryMethod = document.querySelector('input[name="delivery"]:checked').value;

  // Calculate total
  let subtotal = 0;
  cart.forEach(item => {
    subtotal += item.price * item.quantity;
  });

  const deliveryCharge = deliveryMethod === 'express' ? 99 : 0;
  const tax = Math.round(subtotal * 0.05);
  const total = subtotal + deliveryCharge + tax;

  const orderId = 'ORD-' + Math.random().toString(36).substr(2, 9).toUpperCase();

  // Store order details for success handler
  window.razorpayOrderData = {
    orderId: orderId,
    firstName: firstName,
    lastName: lastName,
    phone: phone,
    email: email,
    address: address,
    city: city,
    pincode: pincode,
    state: state,
    country: country,
    deliveryMethod: deliveryMethod === 'express' ? 'Express (1-2 days)' : 'Standard (3-5 days)',
    items: JSON.parse(JSON.stringify(cart)),
    subtotal: subtotal,
    delivery: deliveryCharge,
    tax: tax,
    total: total
  };

  const options = {
    key: 'rzp_live_YOUR_KEY_ID', // Replace with your actual Razorpay key
    amount: total * 100,
    currency: 'INR',
    name: 'FarmerHub',
    description: `Order ${orderId}`,
    image: 'https://via.placeholder.com/64?text=FarmerHub',
    order_id: orderId,
    prefill: {
      name: firstName + ' ' + lastName,
      email: email,
      contact: phone
    },
    notes: {
      orderId: orderId,
      address: address,
      city: city
    },
    handler: function (response) {
      handleRazorpaySuccess(response);
    },
    theme: {
      color: '#2e7d32'
    }
  };

  try {
    const rzp = new Razorpay(options);
    rzp.open();
  } catch (error) {
    showNotification('❌ Razorpay not loaded. Please try Cash on Delivery.');
    console.error('Razorpay Error:', error);
  }
}

function handleRazorpaySuccess(response) {
  const orderData = window.razorpayOrderData;

  showNotification(`✅ Payment Successful!\n\nTransaction ID: ${response.razorpay_payment_id}`);

  // Generate order with payment details
  window.currentOrder = {
    orderId: orderData.orderId,
    orderDate: new Date().toLocaleDateString('en-IN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }),
    ...orderData,
    paymentMethod: 'Razorpay (Card/UPI/Wallet)',
    paymentId: response.razorpay_payment_id
  };

  // Send confirmation email
  sendResendEmail(
    orderData.email,
    `✅ Payment Confirmed - Order ${orderData.orderId}`,
    `Dear ${orderData.firstName},\n\nYour payment has been successfully processed!\n\nOrder ID: ${orderData.orderId}\nTransaction ID: ${response.razorpay_payment_id}\nTotal Amount: ₹${orderData.total}\n\nYour order will be dispatched within 24 hours.\n\nBest Regards,\nFarmerHub Team`
  );

  // Display confirmation
  displayOrderConfirmation();

  // Navigate to confirmation page
  setTimeout(() => {
    showSection('confirmation');
  }, 1000);

  // Clear cart
  cart = [];
  updateCartCount();
}

function displayOrderConfirmation() {
  const order = window.currentOrder;

  // Set order ID and date
  document.getElementById('orderId').textContent = order.orderId;
  document.getElementById('orderDate').textContent = order.orderDate;

  // Display order items
  let itemsHtml = '';
  order.items.forEach(item => {
    const itemTotal = item.price * item.quantity;
    itemsHtml += `
      <div style="display: grid; grid-template-columns: 1fr auto auto; gap: 10px; padding: 10px 0; border-bottom: 1px solid #e0e0e0;">
        <span>${item.name}</span>
        <span>x${item.quantity}</span>
        <span style="text-align: right;">₹${itemTotal}</span>
      </div>
    `;
  });
  document.getElementById('confirmationItems').innerHTML = itemsHtml;

  // Display delivery address
  const addressHtml = `
    <div style="background: #f5f5f5; padding: 15px; border-radius: 8px; font-size: 14px;">
      <p style="margin: 0 0 8px 0;"><strong>${order.firstName} ${order.lastName}</strong></p>
      <p style="margin: 0 0 8px 0;">${order.address}</p>
      <p style="margin: 0 0 8px 0;">${order.city}, ${order.state} ${order.pincode}</p>
      <p style="margin: 0 0 8px 0;">${order.country}</p>
      <p style="margin: 0 0 0 0; color: #757575;"><strong>📱 ${order.phone}</strong></p>
    </div>
  `;
  document.getElementById('deliveryAddressDisplay').innerHTML = addressHtml;

  // Display payment summary
  document.getElementById('confSubtotal').textContent = '₹' + order.subtotal;
  document.getElementById('confDelivery').textContent = order.delivery === 0 ? 'Free' : '₹' + order.delivery;
  document.getElementById('confTax').textContent = '₹' + order.tax;
  document.getElementById('confTotal').textContent = '₹' + order.total;

  // Display delivery method and payment method
  document.getElementById('deliveryMethodDisplay').textContent = order.deliveryMethod;
  document.getElementById('paymentMethodDisplay').textContent = order.paymentMethod;
}

function goBackToCart() {
  // Navigate back to cart modal
  toggleCart();
  showSection('buy');
}

function trackOrder() {
  if (window.currentOrder) {
    const order = window.currentOrder;
    // Show tracking info
    const trackingInfo = `
📦 ORDER #${order.orderId}
━━━━━━━━━━━━━━━━━━
Status: Processing
Expected Delivery: ${order.deliveryMethod}
Items: ${order.items.length}
Amount: ₹${order.total}

📍 Shipped to:
${order.address}
${order.city}, ${order.state}

📞 Contact: ${order.phone}

You'll receive SMS updates on this number.
    `;
    alert(trackingInfo);
  } else {
    showNotification('❌ No order to track');
  }
}

function continueShoppingFromConfirmation() {
  showSection('home');
  showNotification('🛒 Ready to shop! Visit Buy section to browse products.');
}

// ==================== UTILITY FUNCTIONS ====================
function showNotification(message) {
  // Create notification element
  const notification = document.createElement('div');
  notification.style.cssText = `
    position: fixed;
    top: 80px;
    right: 20px;
    background: #4caf50;
    color: white;
    padding: 15px 20px;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    z-index: 2000;
    animation: slideIn 0.3s ease-in;
  `;
  notification.textContent = message;

  document.body.appendChild(notification);

  // Remove after 3 seconds
  setTimeout(() => {
    notification.style.animation = 'fadeOut 0.3s ease-out';
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', function () {
  // Hide preloader
  const preloader = document.getElementById('preloader');
  if (preloader) {
    setTimeout(() => {
      preloader.classList.add('fade-out');
    }, 1500); // 1.5s delay for professional feel
  }

  // Restore login state from localStorage
  const savedLoginState = localStorage.getItem('isLoggedIn');
  if (savedLoginState === 'true') {
    isLoggedIn = true;
    currentUser = localStorage.getItem('currentUser');
    currentUserPhone = localStorage.getItem('currentUserPhone');
    currentUserType = localStorage.getItem('currentUserType');
  }

  // Initialize with home page
  showSection('home');
  updateCartCount();

  // Set default user type and nav link
  if (!currentUserType) {
    currentUserType = 'farmer';
  }
  document.querySelectorAll('.nav-link')[0].classList.add('active');

  // Update UI state
  updateLoginButton();
  if (isLoggedIn && currentUser) {
    updateUserGreeting();
  }

  // Load initial data
  loadFeaturedProducts();
  loadMarketPrices();
  if (typeof loadFarmers === 'function') loadFarmers();
  loadMarketProducts(); // Load real products from Firestore
});

// ==================== ADDITIONAL MISSING FUNCTIONS ====================

function performSearch() {
  const searchTerm = document.getElementById('searchInput').value;
  if (!searchTerm.trim()) {
    showNotification('❌ Please enter a search term');
    return;
  }
  showNotification(`🔍 Searching for: ${searchTerm}`);
  showSection('buy');
}

function submitSellForm(event) {
  event.preventDefault();
  const productName = event.target.elements[0].value;
  showNotification(`✅ Your ${productName} has been listed successfully! Buyers will contact you soon.`);
  event.target.reset();
}

// Community posts in-memory store
const communityPosts = [];

async function submitCommunityPost() {
  const content = document.getElementById('postContent').value.trim();
  const mediaInput = document.getElementById('postMedia');
  const file = mediaInput?.files?.[0];

  if (!content && !file) {
    showNotification('❌ Please add text or media before posting');
    return;
  }

  const author = currentUser || 'Anonymous Farmer';
  const postData = { 
    content, 
    author, 
    authorId: null, // could be currentUser.uid if needed
    time: new Date().toISOString() 
  };

  const handlePostSubmit = async (finalPostData) => {
    try {
      const baseUrl = getApiBaseUrl();
      const response = await fetch(`${baseUrl}/api/posts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentUserType || 'farmer' // Default role for testing
        },
        body: JSON.stringify(finalPostData)
      });

      if (!response.ok) throw new Error('Failed to save post to database');
      
      const savedPost = await response.json();
      communityPosts.unshift(savedPost);
      renderCommunityPosts();
      clearPostDraft();
      showNotification('✅ Post published successfully!');
    } catch (err) {
      console.error('Post submission error:', err);
      showNotification('❌ Failed to publish post. Please check your backend connection.');
    }
  };

  if (file) {
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = async function (e) {
        postData.media = { type: 'image', src: e.target.result };
        await handlePostSubmit(postData);
      };
      reader.readAsDataURL(file);
      return;
    } else if (file.type.startsWith('video/')) {
      const url = URL.createObjectURL(file);
      postData.media = { type: 'video', src: url };
      await handlePostSubmit(postData);
      return;
    }
  }

  // no media
  await handlePostSubmit(postData);
}

function clearPostDraft() {
  document.getElementById('postContent').value = '';
  const media = document.getElementById('postMedia');
  if (media) { media.value = ''; }
  const preview = document.getElementById('mediaPreview');
  if (preview) preview.innerHTML = '';
}

function toggleLike(postId) {
  const p = communityPosts.find(x => x.id === postId);
  if (!p) return;
  p.liked = !p.liked;
  p.likes += p.liked ? 1 : -1;
  renderCommunityPosts();
}

function addComment(postId) {
  const input = document.getElementById('commentInput_' + postId);
  if (!input) return;
  const text = input.value.trim();
  if (!text) return;
  const p = communityPosts.find(x => x.id === postId);
  if (!p) return;
  p.comments.push({ text, time: new Date().toISOString(), author: currentUser || 'User' });
  input.value = '';
  renderCommunityPosts();
}

function sharePost(postId) {
  const p = communityPosts.find(x => x.id === postId);
  if (!p) return;
  const shareText = `${p.author}: ${p.content}`;
  if (navigator.share) {
    navigator.share({ title: 'FarmerHub Post', text: shareText }).catch(() => { });
  } else {
    // fallback copy
    navigator.clipboard.writeText(shareText).then(() => {
      showNotification('🔗 Post copied to clipboard!');
    });
  }
}

function renderCommunityPosts() {
  const feed = document.getElementById('communityFeed');
  if (!feed) return;
  const sort = document.getElementById('communitySort')?.value || 'new';
  let posts = [...communityPosts];
  if (sort === 'popular') posts.sort((a, b) => b.likes - a.likes);
  else posts.sort((a, b) => new Date(b.time) - new Date(a.time));

  feed.innerHTML = posts.map(p => {
    const mediaHtml = p.media ? (p.media.type === 'image' ? `<div class="post-media"><img src="${p.media.src}" alt="post image"></div>` : `<div class="post-media"><video controls src="${p.media.src}"></video></div>`) : '';
    const commentsHtml = p.comments.map(c => `<div class="comment"><strong>${c.author}</strong> ${c.text || c.text === 0 ? c.text : c.text}<span class="comment-time"> · ${formatTimeAgo(c.time)}</span></div>`).join('');
    return `
      <div class="post-card card" id="${p.id}">
        <div class="post-top">
          <div class="post-author" onclick="openFarmerModal(null)"><div class="avatar">👨‍🌾</div><div><strong>${p.author}</strong><div class="small-text">${formatTimeAgo(p.time)}</div></div></div>
          <button class="btn btn-sm" onclick="sharePost('${p.id}')">Share</button>
        </div>
        <div class="post-body">
          <p>${escapeHtml(p.content)}</p>
          ${mediaHtml}
        </div>
        <div class="post-actions">
          <button class="btn" onclick="toggleLike('${p.id}')">${p.liked ? '💚' : '🤍'} Like (${p.likes})</button>
          <button class="btn" onclick="document.getElementById('commentInput_${p.id}').focus()">💬 Comment (${p.comments.length})</button>
        </div>
        <div class="comments">
          ${commentsHtml}
          <div class="add-comment">
            <input id="commentInput_${p.id}" placeholder="Write a comment...">
            <button class="btn btn-primary" onclick="addComment('${p.id}')">Post</button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function formatTimeAgo(iso) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return Math.floor(diff) + 's';
  if (diff < 3600) return Math.floor(diff / 60) + 'm';
  if (diff < 86400) return Math.floor(diff / 3600) + 'h';
  return Math.floor(diff / 86400) + 'd';
}

function escapeHtml(text) {
  if (!text) return '';
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function openFarmerModal(farmerId) {
  const modal = document.getElementById('farmerModal');
  const content = document.getElementById('farmerProfileContent');
  // if farmerId provided, show real data, else show current user or sample
  let farmer = null;
  if (farmerId) farmer = farmers.find(f => f.id === farmerId);
  else farmer = farmers?.[0] || null;
  if (!farmer) {
    content.innerHTML = '<p>No profile available</p>';
  } else {
    content.innerHTML = `
      <div class="farmer-profile">
        <div class="profile-top"><div class="profile-avatar">${farmer.image}</div>
        <div><h2>${farmer.name}</h2><div class="small-text">${farmer.location?.text || ''}</div></div></div>
        <div class="profile-overview">
          <p><strong>Farming type:</strong> ${farmer.identity?.farmingType || ''}</p>
          <p><strong>Experience:</strong> ${farmer.identity?.yearsExperience || ''} years</p>
          <p><strong>Major crops:</strong> ${farmer.overview?.majorCrops?.join(', ') || ''}</p>
          <p><strong>Contact:</strong> ${farmer._contact?.phone || 'Hidden'}</p>
        </div>
      </div>
    `;
  }
  modal.classList.remove('hidden');
}

function closeFarmerModal() { document.getElementById('farmerModal').classList.add('hidden'); }

// initial sample posts
(function initCommunity() {
  const sampleNames = ['Ramesh Kumar', 'Priya Singh', 'Anitha R.', 'Vikram Patel', 'Suresh Yadav', 'Latha N.', 'Kumaravel', 'Radha Devi', 'Manoj K.', 'Sunita M.'];
  const sampleComments = ['Great!', 'Nice work', 'Awesome!', 'Thanks for sharing', 'Very helpful', 'Looks good', 'Amazing!', 'How did you do this?', 'Could you share more?'];
  const mediaImages = Array.from({ length: 15 }, (_, i) => `https://via.placeholder.com/600x400?text=Image+${i + 1}`);
  const mediaVideos = ['https://www.w3schools.com/html/mov_bbb.mp4'];

  function rand(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  for (let i = 0; i < 30; i++) {
    const id = 'p' + (i + 1);
    const author = rand(sampleNames);
    const content = rand(['Just finished harvest!', 'Look at this crop', 'Sharing farming tips', 'Reel from my farm']);
    let media = null;
    if (Math.random() < 0.7) {
      if (Math.random() < 0.8) media = { type: 'image', src: rand(mediaImages) };
      else media = { type: 'video', src: rand(mediaVideos) };
    }
    const likes = Math.floor(Math.random() * 50);
    const comments = [];
    const numc = Math.floor(Math.random() * 5);
    for (let j = 0; j < numc; j++) comments.push({ author: rand(sampleNames), text: rand(sampleComments), time: new Date(Date.now() - Math.random() * 86400000).toISOString() });
    const t = new Date(Date.now() - Math.random() * 86400000 * 5).toISOString();
    communityPosts.push({ id, author, content, media, likes, liked: false, comments, time: t });
  }
  renderCommunityPosts();
  // populate members list
  const members = document.getElementById('membersList');
  if (members && typeof farmers !== 'undefined') {
    members.innerHTML = farmers.slice(0, 6).map(f => `<div class="member" onclick="openFarmerModal(${f.id})"><div class="avatar">${f.image}</div><div><strong>${f.name}</strong><div class="small-text">${f.location?.text || ''}</div></div></div>`).join('');
  }
})();

function handleInsuranceEnquiry(planName) {
  showNotification(`📋 Checking eligibility for ${planName}...`);
  setTimeout(() => {
    showNotification('✅ You\'re eligible! Fill the application form to proceed.');
  }, 1000);
}

function searchDiseases() {
  const searchTerm = document.getElementById('diseaseSearch').value.toLowerCase();
  const diseaseCards = document.querySelectorAll('.disease-card');

  diseaseCards.forEach(card => {
    const title = card.querySelector('h4').textContent.toLowerCase();
    const content = card.textContent.toLowerCase();

    if (title.includes(searchTerm) || content.includes(searchTerm)) {
      card.style.display = 'block';
    } else {
      card.style.display = 'none';
    }
  });
}

function proceedToCheckout() {
  // Check if user is logged in before proceeding to checkout
  if (!isLoggedIn) {
    showNotification('🔒 Please login first to proceed to checkout.');
    toggleLoginModal();
    return;
  }

  if (cart.length === 0) {
    showNotification('❌ Your cart is empty');
    return;
  }

  // Close cart modal
  try {
    document.getElementById('cartModal').classList.add('hidden');
  } catch (e) { }

  // Navigate to checkout
  showSection('checkout');
  showNotification('🛒 Proceed to fill delivery address');
}

// Populate featured products on home page
function loadFeaturedProducts() {
  const featuredContainer = document.getElementById('featuredProducts');
  if (!featuredContainer) return;

  products.slice(0, 3).forEach(product => {
    const productCard = document.createElement('div');
    productCard.className = 'product-card';
    productCard.innerHTML = `
      <div style="height: 150px; background: #e8f5e9; display: flex; align-items: center; justify-content: center; font-size: 48px;">
        ${product.image}
      </div>
      <h3>${product.name}</h3>
      <p class="product-rating">⭐ ${product.rating} (${product.reviews})</p>
      <p class="product-price">₹${product.price} <span style="text-decoration: line-through; color: #999;">₹${product.originalPrice}</span></p>
      <p style="color: #f44336; font-weight: bold;">🔥 ${product.discount}% OFF</p>
      <button class="btn btn-primary" onclick="addToCart('${product.name}', ${product.price})">Add to Cart</button>
    `;
    featuredContainer.appendChild(productCard);
  });
}

// Load market prices data
function loadMarketPrices() {
  const pricesTableBody = document.getElementById('pricesTableBody');
  if (!pricesTableBody) return;

  const prices = [
    { crop: 'Rice', mandi: 'Chennai', rate: 2100, change: '+2%', max: 2150, min: 2050, updated: 'Today 2:30 PM' },
    { crop: 'Wheat', mandi: 'Delhi', rate: 2300, change: '+1.5%', max: 2350, min: 2250, updated: 'Today 1:45 PM' },
    { crop: 'Cotton', mandi: 'Mumbai', rate: 4800, change: '-0.5%', max: 5000, min: 4700, updated: 'Today 3:00 PM' },
    { crop: 'Sugarcane', mandi: 'Pune', rate: 3200, change: '+0.8%', max: 3250, min: 3100, updated: 'Today 2:15 PM' },
    { crop: 'Tomato', mandi: 'Chennai', rate: 1600, change: '+3.2%', max: 1650, min: 1550, updated: 'Today 4:00 PM' },
    { crop: 'Onion', mandi: 'Bangalore', rate: 1800, change: '+1.2%', max: 1900, min: 1750, updated: 'Today 3:30 PM' }
  ];

  let html = '';
  prices.forEach(p => {
    const changeClass = p.change.includes('+') ? 'positive' : 'negative';
    html += `
      <tr>
        <td>${p.crop}</td>
        <td>${p.mandi}</td>
        <td>₹${p.rate}</td>
        <td class="${changeClass}">${p.change}</td>
        <td>₹${p.max}</td>
        <td>₹${p.min}</td>
        <td>${p.updated}</td>
      </tr>
    `;
  });

  pricesTableBody.innerHTML = html;
}

// Filter prices by crop and market
function filterPrices() {
  const crop = document.getElementById('cropSelect').value;
  const market = document.getElementById('marketSelect').value;

  if (crop !== 'All Crops' || market !== 'All Markets') {
    showNotification(`🔍 Filtering prices for ${crop !== 'All Crops' ? crop : ''} ${market !== 'All Markets' ? 'in ' + market : ''}`);
  }
}

// ==================== REAL WEATHER SECTION ====================
async function loadWeather() {
  const city = document.getElementById('weatherCity').value.trim() || 'Delhi';
  const loadingEl = document.getElementById('weatherLoading');
  const contentEl = document.getElementById('weatherContent');
  const errorEl = document.getElementById('weatherError');

  // Show loading
  loadingEl.classList.remove('hidden');
  contentEl.classList.add('hidden');
  errorEl.classList.add('hidden');

  try {
    // Get coordinates for the city using Open-Meteo Geocoding API
    const geoResponse = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`);
    const geoData = await geoResponse.json();

    if (!geoData.results || geoData.results.length === 0) {
      throw new Error(`City "${city}" not found. Please try another location.`);
    }

    const location = geoData.results[0];
    const { latitude, longitude, name, admin1, country } = location;

    // Get weather data using Open-Meteo API (free, no API key required)
    const weatherResponse = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,cloud_cover&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code&timezone=auto`
    );
    const weatherData = await weatherResponse.json();

    // Display current weather
    displayCurrentWeather(weatherData.current, name, admin1, country);

    // Display forecast
    displayForecast(weatherData.daily);

    // Display agricultural recommendations
    displayRecommendations(weatherData.current, weatherData.daily);

    loadingEl.classList.add('hidden');
    contentEl.classList.remove('hidden');

  } catch (error) {
    loadingEl.classList.add('hidden');
    errorEl.classList.remove('hidden');
    errorEl.textContent = '❌ ' + error.message;
  }
}

function getWeatherIcon(weatherCode) {
  // WMO Weather interpretation codes
  if (weatherCode === 0 || weatherCode === 1) return '☀️';
  if (weatherCode === 2) return '⛅';
  if (weatherCode === 3 || weatherCode === 45 || weatherCode === 48) return '☁️';
  if (weatherCode === 51 || weatherCode === 53 || weatherCode === 55 || weatherCode === 61 || weatherCode === 63 || weatherCode === 65) return '🌧️';
  if (weatherCode === 71 || weatherCode === 73 || weatherCode === 75 || weatherCode === 77 || weatherCode === 80 || weatherCode === 81 || weatherCode === 82) return '⛈️';
  return '🌤️';
}

function getWeatherDescription(weatherCode) {
  const descriptions = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Foggy',
    48: 'Foggy/Rime',
    51: 'Light drizzle',
    53: 'Moderate drizzle',
    55: 'Dense drizzle',
    61: 'Slight rain',
    63: 'Moderate rain',
    65: 'Heavy rain',
    71: 'Slight snow',
    73: 'Moderate snow',
    75: 'Heavy snow',
    77: 'Snow grains',
    80: 'Slight rain showers',
    81: 'Moderate rain showers',
    82: 'Violent rain showers'
  };
  return descriptions[weatherCode] || 'Unknown';
}

function displayCurrentWeather(current, name, admin1, country) {
  const locationEl = document.getElementById('weatherLocation');
  const dateEl = document.getElementById('weatherDate');
  const tempEl = document.getElementById('weatherTemp');
  const descEl = document.getElementById('weatherDescription');
  const windEl = document.getElementById('weatherWind');
  const humidityEl = document.getElementById('weatherHumidity');
  const rainEl = document.getElementById('weatherRain');
  const cloudEl = document.getElementById('weatherCloud');

  const date = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  locationEl.textContent = `${name}, ${admin1}, ${country}`;
  dateEl.textContent = date;
  tempEl.textContent = `${Math.round(current.temperature_2m)}°C`;
  descEl.textContent = getWeatherIcon(current.weather_code) + ' ' + getWeatherDescription(current.weather_code);
  windEl.textContent = `${current.wind_speed_10m.toFixed(1)} km/h`;
  humidityEl.textContent = `${current.relative_humidity_2m}%`;
  rainEl.textContent = '0 mm';
  cloudEl.textContent = `${current.cloud_cover}%`;
}

function displayForecast(daily) {
  const forecastGrid = document.getElementById('forecastGrid');
  forecastGrid.innerHTML = '';

  const today = new Date();
  for (let i = 0; i < Math.min(7, daily.time.length); i++) {
    const date = new Date(today);
    date.setDate(date.getDate() + i);
    const dateStr = date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

    const card = document.createElement('div');
    card.className = 'forecast-card';
    card.innerHTML = `
      <div class="forecast-date">${dateStr}</div>
      <div class="forecast-icon">${getWeatherIcon(daily.weather_code[i])}</div>
      <div class="forecast-temp">
        <span class="forecast-max">${Math.round(daily.temperature_2m_max[i])}°</span>
        <span class="forecast-min">${Math.round(daily.temperature_2m_min[i])}°</span>
      </div>
      <div class="forecast-description">${getWeatherDescription(daily.weather_code[i])}</div>
      <div class="forecast-rain" style="font-size: 12px; color: #1976d2; margin-top: 5px;">💧 ${daily.precipitation_sum[i].toFixed(1)} mm</div>
    `;
    forecastGrid.appendChild(card);
  }
}

function displayRecommendations(current, daily) {
  const recommendationsEl = document.getElementById('recommendations');
  recommendationsEl.innerHTML = '';

  const recommendations = [];

  // Based on current weather
  if (current.temperature_2m > 35) {
    recommendations.push({
      emoji: '🌡️',
      title: 'High Temperature Alert',
      description: 'Increase irrigation frequency. Consider providing shade nets for sensitive crops like vegetables. Water crops early morning or late evening.'
    });
  }

  if (current.temperature_2m < 10) {
    recommendations.push({
      emoji: '❄️',
      title: 'Cold Weather Alert',
      description: 'Protect sensitive crops with covers. Avoid spraying pesticides. Frost may damage tender plants.'
    });
  }

  if (current.relative_humidity_2m > 80) {
    recommendations.push({
      emoji: '💧',
      title: 'High Humidity',
      description: 'High risk of fungal diseases. Improve ventilation, reduce irrigation, and consider fungicide sprays.'
    });
  }

  if (current.relative_humidity_2m < 30) {
    recommendations.push({
      emoji: '🌵',
      title: 'Low Humidity - Dry Air',
      description: 'Increase irrigation frequency. Mulch the soil to retain moisture. Watch for pest infestations.'
    });
  }

  if (current.wind_speed_10m > 20) {
    recommendations.push({
      emoji: '💨',
      title: 'Strong Winds',
      description: 'Avoid spraying pesticides/fertilizers. If applicable, provide windbreaks for young plants.'
    });
  }

  // Based on forecast
  const nextRain = daily.precipitation_sum.slice(0, 3).some(p => p > 0);
  if (nextRain) {
    recommendations.push({
      emoji: '🌧️',
      title: 'Rain Expected',
      description: 'Postpone spraying of pesticides/fertilizers. Good time for organic fertilizer application. Ensure good drainage.'
    });
  } else {
    recommendations.push({
      emoji: '☀️',
      title: 'Dry Weather',
      description: 'Ensure consistent irrigation. Plan for spraying fertilizers and pesticides. Check soil moisture regularly.'
    });
  }

  // General recommendations
  recommendations.push({
    emoji: '✅',
    title: 'General Farm Care',
    description: 'Monitor crops daily. Keep weeds under control. Maintain proper spacing. Practice crop rotation.'
  });

  recommendations.forEach(rec => {
    const card = document.createElement('div');
    card.className = 'recommendation-card';
    card.innerHTML = `
      <div class="emoji">${rec.emoji}</div>
      <h4>${rec.title}</h4>
      <p>${rec.description}</p>
    `;
    recommendationsEl.appendChild(card);
  });
}


// ==================== KEYBOARD SHORTCUTS ====================
document.addEventListener('keydown', function (event) {
  // Ctrl+K or Cmd+K for search focus
  if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
    event.preventDefault();
    document.getElementById('searchInput').focus();
  }

  // Esc to close modals
  if (event.key === 'Escape') {
    document.getElementById('loginModal').classList.add('hidden');
    document.getElementById('cartModal').classList.add('hidden');
  }
});

// ==================== SMOOTH SCROLLING ====================
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    const href = this.getAttribute('href');
    if (href !== '#') {
      e.preventDefault();
    }
  });
});

// ==================== RESEND EMAIL API KEY ====================
const RESEND_API_KEY = 're_BsZz1cxa_EgPJo4PXUJ4uqxkjLL9Fe26T';
const RESEND_API_URL = 'https://api.resend.com/emails';

// ==================== ADMIN PANEL FUNCTIONS ====================
function showAdminPanel() {
  // Check if user is admin
  if (currentUserType !== 'admin') {
    showNotification('❌ Access Denied! Only admins can access this panel.');
    return;
  }
  showSection('adminPanel');
  loadAdminDashboard();
}

function showAdminTab(tabName) {
  // Hide all tabs
  document.querySelectorAll('.admin-tab-content').forEach(tab => tab.classList.remove('active'));
  document.querySelectorAll('.admin-tab-btn').forEach(btn => btn.classList.remove('active'));

  // Show selected tab
  const contentTab = document.getElementById(tabName + 'Tab');
  if (contentTab) contentTab.classList.add('active');

  // Mark button as active
  const targetBtn = document.querySelector(`.admin-tab-btn[onclick*="'${tabName}'"]`);
  if (targetBtn) targetBtn.classList.add('active');

  // Load tab data
  if (tabName === 'approvals') loadAdminActivity();
  else if (tabName === 'products') loadAdminProducts();
  else if (tabName === 'kyc') loadKYCRequests();
  else if (tabName === 'sellers') loadSellerManagement();
  else if (tabName === 'disputes') loadDisputes();
  else if (tabName === 'analytics') loadAdminAnalytics();
}

function loadAdminDashboard() {
  loadAdminAnalytics();
  loadPendingApprovals();
}

function loadPendingApprovals() {
  // Sample pending approvals
  const pendingApprovals = [
    {
      id: 1,
      name: 'Ramesh Kumar',
      phone: '9123456789',
      type: 'Farmer',
      crops: ['Rice', 'Sugarcane'],
      location: 'Chennai, TN',
      joinDate: '2026-03-01',
      documents: 'Aadhar, Land Certificate',
      status: 'pending'
    },
    {
      id: 2,
      name: 'Priya Singh',
      phone: '9876543210',
      type: 'Farmer',
      crops: ['Vegetables', 'Organic'],
      location: 'Bangalore, KA',
      joinDate: '2026-02-28',
      documents: 'PAN, Aadhar, Organic Certificate',
      status: 'pending'
    }
  ];

  const approvalsList = document.getElementById('pendingApprovalsList');
  approvalsList.innerHTML = '';

  pendingApprovals.forEach(approval => {
    const card = document.createElement('div');
    card.className = 'approval-card';
    card.innerHTML = `
      <div class="approval-header">
        <h3>${approval.name}</h3>
        <span class="approval-type">${approval.type}</span>
      </div>
      <div class="approval-details">
        <p><strong>📱 Phone:</strong> ${approval.phone}</p>
        <p><strong>🌾 Crops:</strong> ${approval.crops.join(', ')}</p>
        <p><strong>📍 Location:</strong> ${approval.location}</p>
        <p><strong>📄 Documents:</strong> ${approval.documents}</p>
        <p><strong>📅 Applied:</strong> ${approval.joinDate}</p>
      </div>
      <div class="approval-actions">
        <button class="btn btn-success" onclick="approveUser(${approval.id}, '${approval.name}', '${approval.phone}')">✅ Approve</button>
        <button class="btn btn-danger" onclick="rejectUser(${approval.id}, '${approval.name}')">❌ Reject</button>
        <button class="btn btn-secondary" onclick="requestMoreInfo(${approval.id}, '${approval.name}')">❓ Request Info</button>
      </div>
    `;
    approvalsList.appendChild(card);
  });
}

function loadKYCRequests() {
  const kycList = document.getElementById('kycList');
  kycList.innerHTML = `
    <div class="kyc-card">
      <h4>👤 Rajesh Patel</h4>
      <p><strong>Aadhar:</strong> 1234 5678 9012 ✓ Verified</p>
      <p><strong>PAN:</strong> ABCDE1234F - Pending</p>
      <p><strong>Bank Account:</strong> ****1234 ✓ Verified</p>
      <div style="margin-top: 15px;">
        <button class="btn btn-success" onclick="approveKYC('Rajesh Patel')">✅ Approve KYC</button>
        <button class="btn btn-secondary" onclick="requestKYCRevision('Rajesh Patel')">📝 Request Revision</button>
      </div>
    </div>
    <div class="kyc-card">
      <h4>👨‍🌾 Meera Sharma</h4>
      <p><strong>Aadhar:</strong> 9876 5432 1098 - Pending Verification</p>
      <p><strong>Farm Registration:</strong> FR-2026-001 ✓ Verified</p>
      <p><strong>Documents:</strong> Aadhar copy uploaded</p>
      <div style="margin-top: 15px;">
        <button class="btn btn-primary" onclick="verifyDocument('Meera Sharma', 'Aadhar')">🔍 Verify Document</button>
        <button class="btn btn-danger" onclick="rejectKYC('Meera Sharma')">❌ Reject</button>
      </div>
    </div>
  `;
}

function loadSellerManagement() {
  const sellersList = document.getElementById('sellersList');
  sellersList.innerHTML = `
    <table class="sellers-table-view">
      <thead>
        <tr>
          <th>Seller Name</th>
          <th>Status</th>
          <th>Revenue</th>
          <th>Orders</th>
          <th>Rating</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Farmer Anand Kumar</td>
          <td><span class="status-badge active">✓ Active</span></td>
          <td>₹5,40,000</td>
          <td>127</td>
          <td>⭐ 4.8/5</td>
          <td>
            <button class="btn btn-small btn-secondary" onclick="manageSeller('Anand')">Manage</button>
            <button class="btn btn-small btn-danger" onclick="suspendSeller('Anand')">Suspend</button>
          </td>
        </tr>
        <tr>
          <td>Farmer Priya Sharma</td>
          <td><span class="status-badge active">✓ Active</span></td>
          <td>₹2,30,000</td>
          <td>89</td>
          <td>⭐ 4.6/5</td>
          <td>
            <button class="btn btn-small btn-secondary" onclick="manageSeller('Priya')">Manage</button>
            <button class="btn btn-small btn-danger" onclick="suspendSeller('Priya')">Suspend</button>
          </td>
        </tr>
        <tr>
          <td>Farmer Rajesh Patel</td>
          <td><span class="status-badge inactive">⊘ Inactive</span></td>
          <td>₹1,10,000</td>
          <td>45</td>
          <td>⭐ 4.2/5</td>
          <td>
            <button class="btn btn-small btn-primary" onclick="activateSeller('Rajesh')">Activate</button>
            <button class="btn btn-small btn-secondary" onclick="manageSeller('Rajesh')">Manage</button>
          </td>
        </tr>
      </tbody>
    </table>
  `;
}

function loadDisputes() {
  const disputesList = document.getElementById('disputesList');
  disputesList.innerHTML = `
    <div class="dispute-card">
      <h4>⚖️ Order Dispute - ORD-2026-001</h4>
      <p><strong>Buyer:</strong> Rajesh Kumar | <strong>Seller:</strong> Anand Farms</p>
      <p><strong>Issue:</strong> Quality mismatch - Rice contains broken grains</p>
      <p><strong>Filed:</strong> 2026-03-01</p>
      <p><strong>Status:</strong> <span style="color: #ff9800;">🟡 Pending Review</span></p>
      <div style="margin-top: 10px;">
        <button class="btn btn-primary" onclick="resolveDispute('ORD-2026-001', 'refund')">💰 Refund</button>
        <button class="btn btn-secondary" onclick="resolveDispute('ORD-2026-001', 'resend')">🔄 Resend</button>
        <button class="btn btn-success" onclick="resolveDispute('ORD-2026-001', 'partial')">⚡ Partial Refund</button>
      </div>
    </div>
    <div class="dispute-card">
      <h4>⚖️ Payment Dispute - PAY-2026-005</h4>
      <p><strong>Seller:</strong> Priya Organic Farm</p>
      <p><strong>Issue:</strong> Payment not received for completed order</p>
      <p><strong>Amount:</strong> ₹8,500</p>
      <p><strong>Status:</strong> <span style="color: #ff9800;">🟡 Under Investigation</span></p>
      <div style="margin-top: 10px;">
        <button class="btn btn-success" onclick="processPayment('PAY-2026-005')">✅ Process Payment</button>
        <button class="btn btn-danger" onclick="rejectDispute('PAY-2026-005')">❌ Reject Claim</button>
      </div>
    </div>
  `;
}

function loadAdminAnalytics() {
  document.getElementById('totalFarmers').textContent = '342';
  document.getElementById('totalBuyers').textContent = '1,256';
  document.getElementById('totalOrders').textContent = '5,834';
  document.getElementById('totalRevenue').textContent = '₹48,50,000';
}

function approveUser(userId, name, phone) {
  showNotification(`✅ Approval processing for ${name}...`);

  // Send approval email
  sendResendEmail(
    phone + '@farmer.com', // Placeholder - use actual email
    `Welcome to FarmerHub - Account Approved! 🎉`,
    `Dear ${name},\n\nYour FarmerHub account has been approved! You can now start listing and selling your agricultural products.\n\n✅ Your profile is verified\n✅ You can accept payments via Razorpay\n\nStart selling now!\n\nBest Regards,\nFarmerHub Team`
  );

  setTimeout(() => {
    showNotification(`✅ ${name} has been approved and notified!`);
  }, 1500);
}

function rejectUser(userId, name) {
  showNotification(`❌ User ${name} has been rejected.`);
}

function requestMoreInfo(userId, name) {
  showNotification(`❓ Information request sent to ${name}`);
}

function approveKYC(name) {
  showNotification(`✅ KYC verification approved for ${name}!`);
  sendResendEmail(
    'farmer@example.com',
    `KYC Verification Complete - ${name}`,
    `Your KYC verification has been successfully completed. You can now process payments.`
  );
}

function requestKYCRevision(name) {
  showNotification(`📝 KYC revision requested from ${name}`);
}

function verifyDocument(name, docType) {
  showNotification(`🔍 Verifying ${docType} for ${name}...`);
}

function rejectKYC(name) {
  showNotification(`❌ KYC rejected for ${name}`);
}

function manageSeller(name) {
  showNotification(`⚙️ Managing seller: ${name}`);
}

function suspendSeller(name) {
  showNotification(`⏸️ Seller ${name} has been suspended`);
}

function activateSeller(name) {
  showNotification(`✅ Seller ${name} has been activated`);
}

function resolveDispute(orderId, resolution) {
  const msg = resolution === 'refund' ? 'Full Refund' : resolution === 'resend' ? 'Resend Product' : 'Partial Refund';
  showNotification(`✅ Dispute ${orderId} resolved with ${msg}`);
}

function rejectDispute(payId) {
  showNotification(`❌ Dispute claim ${payId} rejected`);
}

function processPayment(payId) {
  showNotification(`✅ Payment ${payId} processed successfully`);
}

function searchKYC() {
  const searchTerm = document.getElementById('kycSearch').value;
  showNotification(`🔍 Searching KYC records for: ${searchTerm}`);
}

function filterSellers() {
  const status = document.getElementById('sellerStatusFilter').value;
  showNotification(`📊 Filtering sellers by status: ${status || 'All'}`);
}

// ==================== ENHANCED SELL FORM FUNCTIONS ====================
let currentSellStep = 1;
let sellFormData = {};

function goToSellStep(step) {
  // Validate current step before moving
  if (step > currentSellStep && !validateSellStep(currentSellStep)) {
    showNotification('❌ Please fill all required fields');
    return;
  }

  // Save data from current step
  saveSellStepData(currentSellStep);

  // Hide all steps
  document.querySelectorAll('.sell-step').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.progress-step').forEach(p => p.classList.remove('active'));

  // Show new step
  const stepEl = document.getElementById('sellStep' + step);
  if (stepEl) {
    stepEl.classList.add('active');
    document.getElementById('step' + step).classList.add('active');
  }

  // If moving to review step, populate review data
  if (step === 4) {
    populateReviewSection();
  }

  currentSellStep = step;
  window.scrollTo(0, 0);
}

function validateSellStep(step) {
  if (step === 1) {
    const category = document.getElementById('productCategory').value;
    const name = document.getElementById('productName').value;
    const price = document.getElementById('productPrice').value;
    return category && name && price;
  } else if (step === 2) {
    const grade = document.getElementById('productGrade').value;
    const method = document.getElementById('farmingMethod').value;
    const delivery = document.getElementById('deliveryType').value;
    const location = document.getElementById('productLocation').value;
    return grade && method && delivery && location;
  } else if (step === 3) {
    const fullName = document.getElementById('kycFullName').value;
    const aadhar = document.getElementById('kycAadhar').value;
    const account = document.getElementById('bankAccount').value;
    const ifsc = document.getElementById('ifscCode').value;
    return fullName && aadhar && account && ifsc;
  }
  return true;
}

function saveSellStepData(step) {
  if (step === 1) {
    sellFormData.category = document.getElementById('productCategory').value;
    sellFormData.name = document.getElementById('productName').value;
    sellFormData.price = document.getElementById('productPrice').value;
    sellFormData.unit = document.getElementById('productUnit').value;
    sellFormData.quantity = document.getElementById('productQuantity').value;
    sellFormData.harvestDate = document.getElementById('harvestDate').value;
    sellFormData.description = document.getElementById('productDescription').value;
  } else if (step === 2) {
    sellFormData.grade = document.getElementById('productGrade').value;
    sellFormData.farmingMethod = document.getElementById('farmingMethod').value;
    sellFormData.pesticide = document.getElementById('pesticideUsed').value;
    sellFormData.certifications = document.getElementById('certifications').value;
    sellFormData.storage = document.getElementById('storageCondition').value;
    sellFormData.shelfLife = document.getElementById('shelfLife').value;
    sellFormData.delivery = document.getElementById('deliveryType').value;
    sellFormData.location = document.getElementById('productLocation').value;
    sellFormData.deliveryRadius = document.getElementById('deliveryRadius').value;
  } else if (step === 3) {
    sellFormData.kycName = document.getElementById('kycFullName').value;
    sellFormData.aadhar = document.getElementById('kycAadhar').value;
    sellFormData.pan = document.getElementById('kycPAN').value;
    sellFormData.farmReg = document.getElementById('kycFarmReg').value;
    sellFormData.bankAccount = document.getElementById('bankAccount').value;
    sellFormData.ifsc = document.getElementById('ifscCode').value;
  }
}

function populateReviewSection() {
  const productInfo = document.getElementById('reviewProductInfo');
  const kycInfo = document.getElementById('reviewKycInfo');

  productInfo.innerHTML = `
    <p><strong>📦 Product:</strong> ${sellFormData.name}</p>
    <p><strong>🏷️ Price:</strong> ₹${sellFormData.price} per ${sellFormData.unit}</p>
    <p><strong>📊 Quantity:</strong> ${sellFormData.quantity} ${sellFormData.unit}</p>
    <p><strong>🌾 Farming Method:</strong> ${sellFormData.farmingMethod}</p>
    <p><strong>⭐ Grade:</strong> ${sellFormData.grade}</p>
    <p><strong>📍 Location:</strong> ${sellFormData.location}</p>
    <p><strong>🚚 Delivery:</strong> ${sellFormData.delivery}</p>
  `;

  kycInfo.innerHTML = `
    <p><strong>👤 Name:</strong> ${sellFormData.kycName}</p>
    <p><strong>🆔 Aadhar:</strong> ****${sellFormData.aadhar.slice(-4)}</p>
    <p><strong>🏦 Bank Account:</strong> ****${sellFormData.bankAccount.slice(-4)}</p>
    <p><strong>✅ Status:</strong> KYC Submitted for Verification</p>
  `;
}

function updateDynamicFields() {
  const category = document.getElementById('productCategory').value;
  // Could add category-specific fields here in future
}

function submitEnhancedSellForm(event) {
  event.preventDefault();

  saveSellStepData(3);

  // Save to database/Firebase
  const listingData = {
    seller: currentUser,
    phone: currentUserPhone,
    ...sellFormData,
    status: 'pending_approval',
    createdAt: new Date().toISOString(),
    id: 'LST-' + Math.random().toString(36).substr(2, 9).toUpperCase()
  };

  showNotification('📤 Submitting your product listing...');

  // Simulate upload
  setTimeout(() => {
    showNotification(`✅ Listing submitted! ID: ${listingData.id}\n\n🔍 Our team will verify within 24 hours.\n📱 You'll receive SMS confirmation.`);

    // Send email notification
    sendResendEmail(
      currentUser + '@farmer.com',
      '✅ Product Listing Submitted - FarmerHub',
      `Dear ${currentUser},\n\nYour product "${sellFormData.name}" has been submitted for approval.\n\nListing ID: ${listingData.id}\n\nWe will verify your details and notify you within 24 hours.\n\nBest Regards,\nFarmerHub Team`
    );

    // Reset form
    event.target.reset();
    currentSellStep = 1;
    goToSellStep(1);
    showSection('dashboard');
  }, 1500);
}

// ==================== RAZORPAY PAYMENT INTEGRATION ====================
function initializeRazorpay(orderId, amount, email, phone) {
  const options = {
    key: 'rzp_test_iKpjTfVp9nO5xQ', // Test Key - Always use test keys for development
    amount: amount * 100, // Amount in paise
    currency: 'INR',
    name: 'FarmerHub Marketplace',
    description: `Order ${orderId}`,
    image: 'https://cdn-icons-png.flaticon.com/512/2972/2972130.png',
    prefill: {
      name: currentUser || 'Valued Customer',
      email: email || 'customer@example.com',
      contact: phone || '9999999999'
    },
    notes: {
      address: document.getElementById('address')?.value || 'Not provided'
    },
    theme: {
      color: '#2e7d32'
    },
    handler: function (response) {
      handleRazorpaySuccess(response, orderId, amount);
    },
    modal: {
      ondismiss: function () {
        showNotification('⚠️ Payment modal closed.');
      }
    }
  };

  const rzp = new Razorpay(options);
  rzp.open();
}


function handleRazorpaySuccess(response, orderId, amount) {
  showNotification(`✅ Payment successful!\n\nTransaction ID: ${response.razorpay_payment_id}\nOrder: ${orderId}`);

  // Send email receipt
  sendResendEmail(
    currentUser + '@example.com',
    `✅ Payment Confirmed - Order ${orderId}`,
    `Your payment of ₹${amount} has been successfully processed.\n\nPayment ID: ${response.razorpay_payment_id}\n\nYour order will be dispatched soon.`
  );

  // Update order status in database
  updateOrderStatus(orderId, 'paid', response.razorpay_payment_id);

  // Show confirmation
  setTimeout(() => {
    showSection('confirmation');
  }, 2000);
}

function proceedToPaymentWithRazorpay() {
  const paymentMethodSelect = document.querySelector('input[name="payment"]:checked');
  const paymentMethod = paymentMethodSelect ? paymentMethodSelect.value : 'razorpay';

  if (paymentMethod !== 'razorpay') {
    proceedToPayment(); // Fallback to original payment method
    return;
  }

  // Get order amount
  let total = 0;
  if(typeof cart !== 'undefined') {
    cart.forEach(item => {
      total += item.price * item.quantity;
    });
    total += 50; // Delivery charge
  } else {
    total = document.getElementById('checkoutTotal')?.textContent.replace('₹', '') || 100;
  }

  // Generate order ID
  const orderId = 'ORD-' + Math.random().toString(36).substr(2, 9).toUpperCase();

  // Initialize Razorpay
  initializeRazorpay(orderId, total, document.getElementById('email')?.value, document.getElementById('phone')?.value);
}

function proceedToPayment() {
  showNotification('💳 Processing cash/manual payment...');
  setTimeout(() => {
    showSection('confirmation');
  }, 1500);
}


// ==================== EMAIL API INTEGRATION (BACKEND) ====================
async function sendBackendEmail(toEmail, subject, htmlBody) {
  try {
    // Detect environment: Use localhost only if we are browsing localhost
    const baseUrl = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') 
      ? 'http://localhost:3000' 
      : ''; // In production, assume same origin (requires a proxy or publicly hosted backend)

    const response = await fetch(`${baseUrl}/api/send-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        to: toEmail,
        subject: subject,
        html: htmlBody
      })
    });
    return await response.json();
  } catch (err) {
    console.warn('Backend email failed - making sure server.js is running:', err);
  }
}

async function sendResendEmail(toEmail, subject, htmlBody) {
  // Use our secure backend instead of direct API call
  return await sendBackendEmail(toEmail, subject, htmlBody);
}

// ==================== ADMIN INITIALIZATION ====================
function showAdminPanelNavItem() {
  if (currentUserType === 'admin') {
    const adminNav = document.getElementById('navAdminPanel');
    if (adminNav) adminNav.style.display = 'inline-block';
  }
}
/* ====================== ROLE-BASED ROUTING & HERO ======================
   openLoginWithRole() — called from hero CTA buttons
   After login, routes users to the right section based on their role
   ===================================================================== */

// Pre-select a role from the hero landing and open login modal
function openLoginWithRole(role) {
  // Store intended role so we can pre-select it in the modal
  window._intendedRole = role;
  // Open the login modal
  if (typeof toggleLoginOrShowProfile === 'function') {
    toggleLoginOrShowProfile();
  } else if (typeof openLoginModal === 'function') {
    openLoginModal();
  } else {
    // Fallback: click login button
    const btn = document.getElementById('loginBtn');
    if (btn) btn.click();
  }

  // After modal opens, click the right role button
  setTimeout(() => {
    const roleMap = { farmer: 'farmer', buyer: 'buyer', admin: 'admin' };
    const btns = document.querySelectorAll('.user-type-btn');
    btns.forEach(btn => {
      if (btn.textContent.toLowerCase().includes(roleMap[role])) {
        btn.click();
      }
    });
    // Also try buttons with data-role or id matching
    const roleBtn = document.getElementById('roleBtn' + role.charAt(0).toUpperCase() + role.slice(1))
      || document.querySelector(`[data-role="${role}"]`);
    if (roleBtn) roleBtn.click();
  }, 300);
}

// Hide hero section once user logs in; show role-specific welcome + redirect
function handleRoleBasedRedirect(userRole) {
  // Hide the hero landing once logged in
  const hero = document.getElementById('heroLanding');
  const featStrip = document.querySelector('.features-strip');
  if (hero) hero.style.display = 'none';
  if (featStrip) featStrip.style.display = 'none';

  // Show role-based welcome banner in home section
  const greetingEl = document.getElementById('userGreeting');
  if (greetingEl) greetingEl.classList.remove('hidden');

  // Route to the right section
  const role = (userRole || '').toLowerCase();
  if (role === 'farmer') {
    showSection('dashboard');
  } else if (role === 'buyer') {
    showSection('buy');
  } else if (role === 'admin') {
    if (typeof showAdminPanel === 'function') showAdminPanel();
    else showSection('adminPanel');
  } else {
    showSection('home');
  }
}

// Patch: after login, inject role-based redirect
(function patchLoginSuccess() {
  const originalOnAuthChange = window.onAuthStateChanged;
  const auth = window.firebaseAuth;
  if (!auth) return;

  // Listen for the first auth state change after page loads
  auth.onAuthStateChanged(function (user) {
    if (user) {
      window.isLoggedIn = true;
      // Also update local state
      if (typeof isLoggedIn !== 'undefined') isLoggedIn = true;

      // Update UI
      if (typeof updateLoginButton === 'function') updateLoginButton();

      // Retrieve userRole from Firestore if possible
      const db = window.firebaseDb;
      if (db) {
        db.collection('users').doc(user.uid).get().then(doc => {
          if (doc.exists) {
            const role = doc.data().role || doc.data().userType || '';
            if (role) {
              window.currentUserType = role;
              handleRoleBasedRedirect(role);
            }
          }
        }).catch(() => { });
      }
    } else {
      // Not logged in - ensure home section shows hero
      if (window.showSection) showSection('home');
    }
  });
})();

/* ====================== DASHBOARD VISUALIZATIONS ====================== */

function initDashboardCharts() {
  const revenueCtx = document.getElementById('revenueChart');
  const categoryCtx = document.getElementById('categoryChart');
  const demandCtx = document.getElementById('demandChart');

  if (!revenueCtx || !categoryCtx || !demandCtx) return;

  // Revenue Trend Chart
  new Chart(revenueCtx, {
    type: 'line',
    data: {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
      datasets: [{
        label: 'Revenue (₹)',
        data: [12000, 19000, 15000, 25000, 22000, 30000],
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        tension: 0.4,
        fill: true,
        pointBackgroundColor: '#10b981',
        pointBorderColor: '#fff',
        pointHoverRadius: 6
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.05)' } },
        x: { grid: { display: false } }
      }
    }
  });

  // Category Distribution Chart
  new Chart(categoryCtx, {
    type: 'doughnut',
    data: {
      labels: ['Seeds', 'Fertilizers', 'Equipment', 'Feed'],
      datasets: [{
        data: [35, 25, 20, 20],
        backgroundColor: ['#10b981', '#fbbf24', '#3b82f6', '#f43f5e'],
        borderWidth: 0,
        hoverOffset: 10
      }]
    },
    options: {
      responsive: true,
      cutout: '70%',
      plugins: {
        legend: { position: 'bottom', labels: { boxWidth: 12, padding: 15 } }
      }
    }
  });

  // Regional Demand Impact
  new Chart(demandCtx, {
    type: 'bar',
    data: {
      labels: ['Tamil Nadu', 'Karnataka', 'Maharashtra', 'Punjab', 'UP', 'Kerala'],
      datasets: [{
        label: 'Demand level',
        data: [85, 72, 90, 65, 80, 55],
        backgroundColor: '#10b981',
        borderRadius: 8,
        barThickness: 20
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, max: 100, grid: { color: 'rgba(0,0,0,0.05)' } },
        x: { grid: { display: false } }
      }
    }
  });
}

// Ensure charts init when dashboard is shown
const originalShowSection = window.showSection;
window.showSection = function (id) {
  if (typeof originalShowSection === 'function') {
    originalShowSection(id);
  }
  if (id === 'dashboard') {
    setTimeout(initDashboardCharts, 100);
  }
};

// ==================== REMOVED ID CARD LOGIC ====================

// ==================== FIRESTORE PRODUCT SYNC ====================
async function submitEnhancedSellForm(event) {
  event.preventDefault();
  
  if (!isLoggedIn || currentUserType !== 'farmer') {
    showNotification('❌ Only logged-in farmers can list products.');
    return;
  }

  showNotification('🔄 Listing your product on FarmerHub...');
  
  const productData = {
    name: document.getElementById('productName').value,
    category: document.getElementById('productCategory').value,
    price: parseFloat(document.getElementById('productPrice').value),
    unit: document.getElementById('productUnit').value,
    quantity: parseFloat(document.getElementById('productQuantity').value),
    harvestDate: document.getElementById('harvestDate').value,
    description: document.getElementById('productDescription').value,
    sellerName: currentUser,
    sellerId: firebase.auth().currentUser?.uid,
    timestamp: firebase.firestore.FieldValue.serverTimestamp(),
    status: 'pending', // Pending admin approval
    rating: 5.0,
    reviews: 0,
    image: '🌱' // Default if no image uploaded
  };

  try {
    const docRef = await window.firebaseDb.collection('market_products').add(productData);
    showNotification('✅ Product listed successfully! Awaiting Admin approval.');
    
    // Update admin log
    updateAdminActivity('PRODUCT_LISTING', currentUser, `listed a new product: ${productData.name}`);
    
    // Reset form and return to home
    event.target.reset();
    showSection('home');
  } catch (error) {
    console.error('Firestore Error:', error);
    showNotification('❌ Failed to list product: ' + error.message);
  }
}

async function loadMarketProducts() {
  const productsList = document.getElementById('productsList');
  if (!productsList) return;

  productsList.innerHTML = '<div class="loading-state">Loading fresh products...</div>';

  try {
    // Buyers see only approved products
    const query = window.firebaseDb.collection('market_products')
      .where('status', '==', 'approved');
      
    const snapshot = await query.get();
    
    if (snapshot.empty) {
      productsList.innerHTML = '<div class="empty-state">No products currently available in your region.</div>';
      return;
    }

    productsList.innerHTML = '';
    snapshot.forEach(doc => {
      const product = doc.data();
      const productCard = document.createElement('div');
      productCard.className = 'product-card';
      productCard.innerHTML = `
        <div class="product-img-placeholder">
          ${product.image || '🌱'}
        </div>
        <div class="product-info">
          <span class="category-badge">${product.category}</span>
          <h3>${product.name}</h3>
          <p class="seller-name">👨‍🌾 Seller: ${product.sellerName}</p>
          <p class="product-price">₹${product.price} / ${product.unit}</p>
          <button class="btn btn-primary" onclick="addToCart(${product.id || 0}, '${product.name}', ${product.price})">🛒 Add to Cart</button>
        </div>
      `;
      productsList.appendChild(productCard);
    });
  } catch (error) {
     console.error('Load Products error:', error);
     productsList.innerHTML = 'Error loading products.';
  }
}

async function loadAdminProducts() {
  const tableContainer = document.getElementById('adminProductsList'); 
  if (!tableContainer) return;

  tableContainer.innerHTML = '<h3>Real-time Product Queue</h3>';

  try {
    const snapshot = await window.firebaseDb.collection('market_products').get();
    
    let html = `
      <table class="admin-table" style="width:100%; border-collapse:collapse; margin-top:20px;">
        <thead>
          <tr style="background:#f4f4f4; text-align:left;">
            <th style="padding:12px;">Product</th>
            <th style="padding:12px;">Seller</th>
            <th style="padding:12px;">Price</th>
            <th style="padding:12px;">Status</th>
            <th style="padding:12px;">Actions</th>
          </tr>
        </thead>
        <tbody>
    `;

    snapshot.forEach(doc => {
      const p = doc.data();
      const id = doc.id;
      html += `
        <tr style="border-bottom: 1px solid #eee;">
          <td style="padding:12px;">${p.name}</td>
          <td style="padding:12px;">${p.sellerName}</td>
          <td style="padding:12px;">₹${p.price}</td>
          <td style="padding:12px;">
            <span class="status-badge ${p.status}">${p.status.toUpperCase()}</span>
          </td>
          <td style="padding:12px;">
            ${p.status === 'pending' ? `<button class="btn btn-small" onclick="moderateProduct('${id}', 'approved')" style="background:#2e7d32; color:white;">Approve</button>` : ''}
            <button class="btn btn-small" onclick="moderateProduct('${id}', 'deleted')" style="background:#d32f2f; color:white;">Delete</button>
          </td>
        </tr>
      `;
    });

    html += '</tbody></table>';
    tableContainer.innerHTML += html;

  } catch (error) {
    console.error('Admin Load error:', error);
  }
}

async function moderateProduct(productId, newStatus) {
  try {
    if (newStatus === 'deleted') {
      await window.firebaseDb.collection('market_products').doc(productId).delete();
      showNotification('🗑️ Product removed.');
    } else {
      await window.firebaseDb.collection('market_products').doc(productId).update({ status: newStatus });
      showNotification('✅ Product ' + newStatus);
    }
    loadAdminProducts();
    updateAdminActivity('MODERATION', currentUser, `${newStatus} product ${productId}`);
  } catch (error) {
    showNotification('❌ Moderation failed.');
  }
}

// ==================== ADMIN ACTIVITY LOG ====================
function updateAdminActivity(type, user, action) {
  const activity = JSON.parse(localStorage.getItem('adminActivity') || '[]');
  activity.unshift({
    timestamp: new Date().toLocaleString(),
    type: type,
    user: user,
    action: action
  });
  localStorage.setItem('adminActivity', JSON.stringify(activity.slice(0, 50)));
}

function loadAdminActivity() {
  const list = document.getElementById('pendingApprovalsList');
  const activity = JSON.parse(localStorage.getItem('adminActivity') || '[]');
  
  if (list && activity.length > 0) {
    list.innerHTML = activity.map(item => `
      <div class="activity-card" style="background:white; padding:15px; border-radius:12px; margin-bottom:12px; border-left:5px solid #2e7d32; box-shadow: 0 2px 4px rgba(0,0,0,0.05);">
        <div style="display:flex; justify-content:space-between; margin-bottom: 8px;">
          <span style="font-weight: bold; color: #2e7d32; text-transform: uppercase; font-size: 0.7rem; letter-spacing: 1px;">${item.type} ACTIVITY</span>
          <small style="color: #666;">${item.timestamp}</small>
        </div>
        <div style="font-size: 0.95rem;">
          <strong>${item.user}</strong> ${item.action}
        </div>
      </div>
    `).join('');
  }
}

// Patch existing showAdminPanel to load activity
const oldShowAdminPanel = window.showAdminPanel;
window.showAdminPanel = function() {
  if (typeof oldShowAdminPanel === 'function') oldShowAdminPanel();
  else showSection('adminPanel');
  setTimeout(loadAdminActivity, 100);
};

// Activity Recording Hooks
function submitEnhancedSellForm(event) {
  event.preventDefault();
  
  const formData = {
    name: document.getElementById('productName').value,
    category: document.getElementById('productCategory').value,
    price: document.getElementById('productPrice').value,
    unit: document.getElementById('productUnit').value,
    quantity: document.getElementById('productQuantity').value,
    harvestDate: document.getElementById('harvestDate').value,
    description: document.getElementById('productDescription').value,
    grade: document.getElementById('productGrade').value,
    farmingMethod: document.getElementById('farmingMethod').value,
    location: document.getElementById('productLocation').value,
    images: selectedProductImages // This is the array we populated in previewProductImages
  };

  showNotification('⏳ Submitting your listing with images...');

  // Mock submission success
  setTimeout(() => {
    updateAdminActivity('Listing', currentUser || 'Farmer', `submitted a new product listing: ${formData.name}`);
    showNotification(`✅ Success! Your ${formData.name} is now live with ${formData.images.length} images.`);
    
    // Clear form and state
    event.target.reset();
    document.getElementById('imagePreviewContainer').innerHTML = '';
    selectedProductImages = [];
    
    showSection('buy');
    
    // Record in user activity
    logUserActivity('New Listing', `Added ${formData.name} to the marketplace`);
  }, 2000);
}

const originalOrderSuccess = handleRazorpaySuccess;
handleRazorpaySuccess = function(response, orderId, amount) {
  updateAdminActivity('Purchase', currentUser || 'Buyer', `successfully placed order ${orderId} for ₹${amount}`);
  if (typeof originalOrderSuccess === 'function') originalOrderSuccess(response, orderId, amount);
};

// ==================== USER INFERENCE LOG ====================
function logUserActivity(activityType, details) {
  if (!currentUser) return;
  const userLogsKey = `userInference_${currentUser}`;
  const logs = JSON.parse(localStorage.getItem(userLogsKey) || '[]');
  logs.unshift({
    timestamp: new Date().toLocaleString(),
    type: activityType,
    details: details
  });
  localStorage.setItem(userLogsKey, JSON.stringify(logs.slice(0, 20)));
}

function renderUserActivity() {
  const container = document.querySelector('#dashboard .dashboard-grid');
  if (!container || !currentUser) return;

  const userLogsKey = `userInference_${currentUser}`;
  const logs = JSON.parse(localStorage.getItem(userLogsKey) || '[]');
  
  // Find or create activity section
  let activitySec = document.getElementById('userActivityLog');
  if (!activitySec) {
    activitySec = document.createElement('div');
    activitySec.id = 'userActivityLog';
    activitySec.style.cssText = 'grid-column: 1 / -1; background: white; padding: 20px; border-radius: 12px; margin-top: 20px; box-shadow: 0 4px 6px rgba(0,0,0,0.05);';
    activitySec.innerHTML = '<h3>Personal Activity & AI Inferences</h3><div id="activityLogList"></div>';
    container.parentNode.appendChild(activitySec);
  }

  const list = document.getElementById('activityLogList');
  if (logs.length === 0) {
    list.innerHTML = '<p style="color: #666; font-style: italic;">No recent inferences recorded.</p>';
  } else {
    list.innerHTML = logs.map(log => `
      <div style="border-bottom: 1px solid #eee; padding: 10px 0;">
        <small style="color: #2e7d32; font-weight: bold;">${log.timestamp}</small>
        <p style="margin: 5px 0;"><strong>${log.type}:</strong> ${log.details}</p>
      </div>
    `).join('');
  }
}

// Hook into search to log activity
const originalPerformSearch = performSearch;
performSearch = function() {
  const query = document.getElementById('searchInput')?.value;
  if(query) logUserActivity('Market Search', `Searched for "${query}"`);
  if (typeof originalPerformSearch === 'function') originalPerformSearch();
};

// Update dashboard display
const newerShowSection = window.showSection;
window.showSection = function(id) {
  if (typeof newerShowSection === 'function') newerShowSection(id);
  if (id === 'dashboard') {
    setTimeout(() => {
        renderUserActivity();
        if (typeof renderUserActivityLog === 'function') renderUserActivityLog();
    }, 200);
  }
};

// ==================== MEMBERSHIP CARD GENERATION ====================

function viewFullMembershipCard() {
    const modal = document.getElementById('membershipCardModal');
    const container = document.getElementById('fullCardContainer');
    if (!modal || !container) return;

    // Use specific user data for the card
    const name = currentUser || 'Farmer';
    const id = document.getElementById('displayMembershipId')?.textContent || 'FH-2025-9999';
    const expiry = document.getElementById('displayExpiryDate')?.textContent || '12/25';

    // Build the Card HTML (Using the same classes from membership-card.css)
    const cardHtml = `
        <div id="captureCard" class="membership-card">
            <div class="card-top">
                <div class="card-logo">🌾 FarmerHub</div>
                <div class="card-chip"></div>
            </div>
            <div class="card-body">
                <div class="farmer-photo" style="width: 80px; height: 80px; border-radius: 12px; overflow: hidden; border: 2px solid white;">
                    <img src="https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=ffffff&color=2e7d32&bold=true" alt="Photo" style="width:100%; height:100%; object-fit:cover;">
                </div>
                <div class="card-details" style="margin-left: 20px;">
                    <h2 id="cardName" style="margin:0; font-size:1.1rem; text-transform:uppercase;">${name}</h2>
                    <div class="farmer-id" id="cardId" style="font-family:monospace; font-size:0.9rem; opacity:0.9;">${id}</div>
                    <div class="card-tags" style="display:flex; gap:5px; margin-top:8px;">
                        <span class="tag status-active" style="background:#4caf50; padding:4px 10px; border-radius:20px; font-size:0.7rem;">VERIFIED</span>
                    </div>
                </div>
            </div>
            <div class="card-bottom" style="position: absolute; bottom: 20px; left: 24px; right: 24px; display: flex; justify-content: space-between; align-items: flex-end;">
                <div class="expiry-info">
                    <span style="display:block; font-size:10px; opacity:0.8;">EXPIRES</span>
                    <strong id="cardExpiryDate">${expiry}</strong>
                </div>
                <div class="qr-placeholder" style="width: 50px; height: 50px; background: white; padding: 2px; border-radius: 4px;">
                    <img src="https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=VERIFIED-FARMER-${encodeURIComponent(name)}" alt="QR" style="width:100%; height:100%;">
                </div>
            </div>
        </div>
    `;

    container.innerHTML = cardHtml;
    modal.classList.remove('hidden');
}

function closeMembershipModal() {
    const modal = document.getElementById('membershipCardModal');
    if (modal) modal.classList.add('hidden');
}

async function downloadMembershipCard() {
    const card = document.getElementById('captureCard');
    if (!card) return;

    const btn = document.querySelector('#membershipCardModal .btn-primary');
    const originalText = btn ? btn.innerHTML : 'Download Card';
    
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '⏳ Generating...';
    }

    try {
        const canvas = await html2canvas(card, {
            scale: 2,
            useCORS: true,
            allowTaint: true,
            backgroundColor: null
        });

        const image = canvas.toDataURL("image/jpeg", 0.9);
        const link = document.createElement('a');
        link.download = `FarmerHub-ID-${currentUser || 'ID'}.jpg`;
        link.href = image;
        link.click();
        
        if (typeof showNotification === 'function') {
            showNotification('✅ ID Card downloaded successfully!');
        }
    } catch (err) {
        console.error('Card generation error:', err);
        if (typeof showNotification === 'function') {
            showNotification('❌ Failed to generate ID Card.');
        }
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = originalText;
        }
    }
}

// ==================== SUBSCRIPTION & MEMBERSHIP ====================
function openSubscriptionModal() {
  document.getElementById('subscriptionModal')?.classList.remove('hidden');
}

function closeSubscriptionModal() {
  document.getElementById('subscriptionModal')?.classList.add('hidden');
}

async function paySubscription() {
  try {
    showNotification('💳 Initializing subscription payment...');
    const amount = 399;
    if (typeof Razorpay === 'undefined') {
        showNotification('❌ Payment failed: Razorpay not loaded.');
        return;
    }
    const options = {
      key: 'rzp_test_SKDZaZooYkaanf',
      amount: amount * 100,
      currency: 'INR',
      name: 'FarmerHub Subscription',
      description: 'Monthly Basic Farmer Plan',
      handler: async function (response) {
        showNotification('🎉 Subscription successful! Enjoy premium features.');
        closeSubscriptionModal();
        if (window.updateDocument && firebase.auth().currentUser) {
          await window.updateDocument('users', firebase.auth().currentUser.uid, {
            subscriptionStatus: 'active',
            subscriptionPlan: 'Basic',
            subscriptionDate: firebase.firestore.FieldValue.serverTimestamp()
          });
        }
      },
      prefill: {
        email: firebase.auth().currentUser?.email || '',
        contact: ''
      },
      theme: { color: '#2e7d32' }
    };
    const rzp = new Razorpay(options);
    rzp.open();
  } catch (err) {
    console.error(err);
    showNotification('❌ Payment failed to initiate.');
  }
}

// Global scope support for WhatsApp and Enquiry
window.openWhatsApp = openWhatsApp;
window.openWhatsAppGroup = openWhatsAppGroup;
window.submitEnquiry = submitEnquiry;
window.openSubscriptionModal = openSubscriptionModal;
window.closeSubscriptionModal = closeSubscriptionModal;
window.paySubscription = paySubscription;

async function submitEnquiry(event) {
  event.preventDefault();
  const name = document.getElementById('enquiryName')?.value;
  const email = document.getElementById('enquiryEmail')?.value;
  const subject = document.getElementById('enquirySubject')?.value;
  const message = document.getElementById('enquiryMessage')?.value;

  try {
    showNotification('📬 Sending your enquiry...');
    if (window.addDocument) {
      await window.addDocument('enquiries', {
        name: name || 'Anonymous',
        email: email || 'N/A',
        subject: subject || 'Support Request',
        message: message || '',
        userId: firebase.auth()?.currentUser?.uid || 'guest',
        time: firebase.firestore.FieldValue.serverTimestamp()
      });
      showNotification('✅ Your message has been sent successfully!');
      event.target.reset();
    }
  } catch (err) {
    console.error('Enquiry Error:', err);
    showNotification('❌ Failed to send enquiry. Please try again.');
  }
}
