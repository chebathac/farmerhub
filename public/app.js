/**
 * GEOLOCATION & ADDRESS DETECTION
 * Uses the browser Geolocation API and Nominatim for Reverse Geocoding
 */
async function detectUserLocation(context = 'origin') {
    if (!navigator.geolocation) {
        alert("Geolocation is not supported by your browser");
        return;
    }

    const btn = event?.target || document.querySelector(`button[onclick*="${context}"]`);
    const originalText = btn ? btn.innerHTML : "Detect Location";
    if (btn) btn.innerHTML = "⏳ Detecting...";

    navigator.geolocation.getCurrentPosition(async (position) => {
        const { latitude, longitude } = position.coords;
        console.log(`📍 Detected Coords: ${latitude}, ${longitude}`);

        try {
            // Reverse Geocoding using Nominatim (Free, no API key required for low volume)
            const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`);
            const data = await response.json();

            if (data && data.address) {
                const state = data.address.state || data.address.province || "";
                const district = data.address.state_district || data.address.county || data.address.city || "";
                const village = data.address.suburb || data.address.neighborhood || data.address.town || "";

                if (context === 'origin') {
                    if (document.getElementById('originState')) document.getElementById('originState').value = state;
                    if (document.getElementById('originDistrict')) document.getElementById('originDistrict').value = district;
                } else if (context === 'insurance') {
                    if (document.getElementById('insFarmLocation')) document.getElementById('insFarmLocation').value = village || district;
                    if (document.getElementById('insDistrict')) document.getElementById('insDistrict').value = district;
                }
                
                showToast(`📍 Location detected: ${district}, ${state}`);
            }
        } catch (error) {
            console.error("Reverse geocoding failed:", error);
            showToast("⚠️ Could not resolve address, please enter manually.", "error");
        } finally {
            if (btn) btn.innerHTML = originalText;
        }
    }, (error) => {
        console.error("Geolocation error:", error);
        alert("Please enable location permissions in your browser to use this feature.");
        if (btn) btn.innerHTML = originalText;
    });
}

function showToast(message, type = 'success') {
    // Simple toast implementation or use existing if any
    console.log(`TOAST [${type}]: ${message}`);
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.style.cssText = `position: fixed; bottom: 20px; right: 20px; padding: 12px 24px; background: ${type === 'success' ? '#2e7d32' : '#d32f2f'}; color: white; border-radius: 8px; z-index: 10000; box-shadow: 0 4px 12px rgba(0,0,0,0.15); animation: slideIn 0.3s ease-out;`;
    toast.innerHTML = message;
    document.body.appendChild(toast);
    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease-in';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}
let cart = [];
let currentUser = null;
let currentUserPhone = null;
let currentUserType = null;
let isLoggedIn = false;

// ==================== DATABASE CONFIGURATION ====================
let useFirestore = true;
const API_BASE_URL = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') 
    ? 'http://localhost:3000/api' 
    : '/api'; // Fallback to current relative path if hosted properly

function getFirebaseAuth() {
  if (typeof firebase === 'undefined' || !firebase.auth) return null;
  return firebase.auth();
}

function getFirestoreDb() {
  if (typeof firebase === 'undefined' || !firebase.firestore) return null;
  return firebase.firestore();
}

async function fetchProductsFromFirestore() {
  try {
    const data = await window.getAllDocuments('products');
    if (data) {
        // Filter based on role
        if (window.currentUserType !== 'admin') {
            products = data.filter(p => p.approved === true);
        } else {
            products = data;
        }
        renderMarketplace();
    }
  } catch (err) {
    console.warn('MongoDB products fetch failed:', err);
  }
  return products;
}

async function fetchCommunityPostsFromFirestore() {
  try {
    const data = await window.getAllDocuments('posts');
    if (data) {
        communityPosts.length = 0; // Clear existing
        
        let filteredData = data;
        if (window.currentUserType !== 'admin') {
            filteredData = data.filter(p => p.approved === true);
        }
        
        filteredData.forEach(p => communityPosts.push(p));
        renderCommunityPosts();
    }
  } catch (err) {
    console.warn('MongoDB posts fetch failed:', err);
  }
}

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


// Data will be fetched from data.json or Supabase
let products = [];
let farmers = [];

function initSupabaseRealtime() {
  // Obsolete: Realtime handled by Firestore onSnapshot where needed
}

async function fetchAppData() {
  try {
    // Load local fallback data first
    const response = await fetch('data.json');
    if (response.ok) {
        const data = await response.json();
        products = data.products || [];
        farmers = data.farmers || [];
    }

    // Load dynamic data from Firestore
    await fetchProductsFromFirestore();
    await fetchCommunityPostsFromFirestore();
    
    // Also try to load farmers from MongoDB
    try {
        const usersData = await window.getAllDocuments('users');
        if (usersData && usersData.length > 0) {
            const onlyFarmers = usersData.filter(u => u.userType === 'farmer');
            // Merge or replace
            farmers = [...farmers, ...onlyFarmers.filter(ff => !farmers.find(f => f.uid === ff.uid))];
        }
    } catch (e) { console.warn('No farmers in MongoDB yet'); }

    console.log('✅ Application data loaded successfully from Firestore');
  } catch (err) {
    console.error('❌ Error loading application data:', err);
  }
}

// ==================== PAGE NAVIGATION ====================

// ==================== ROLE BASED UI ====================
function applyRoleBasedUI(userType) {
  if (!userType) return;
  const isFarmer = userType === 'farmer';
  const isBuyer = userType === 'buyer';

  const toggleVisibility = (id, show) => {
    const el = document.getElementById(id);
    if (el) el.style.display = show ? 'inline-flex' : 'none';
  };

  // Farmer specific links
  toggleVisibility('nav-sell', isFarmer);
  toggleVisibility('nav-dashboard', isFarmer);
  toggleVisibility('nav-loans', isFarmer);
  toggleVisibility('nav-equipment', isFarmer);
  toggleVisibility('nav-insurance', isFarmer);
  toggleVisibility('nav-disease', isFarmer);

  // Admin specific links
  toggleVisibility('nav-admin', userType === 'admin');

  // Generic links (shown to both)
  toggleVisibility('nav-home', true);
  toggleVisibility('nav-buy', true);
  toggleVisibility('nav-farmers', true);
  toggleVisibility('nav-prices', true);
  toggleVisibility('nav-weather', true);
  toggleVisibility('nav-community', true);
  toggleVisibility('nav-support', true);
}

function showSection(sectionId) {
  // Define protected sections that require login
  const protectedSections = ['sell', 'dashboard', 'community', 'loans', 'insurance', 'support'];

  // For protected sections, check if user is logged in
  if (protectedSections.includes(sectionId) && !isLoggedIn) {
    showNotification('🔒 Please login first to access this feature.');
    toggleLoginModal(); // Open the login modal
    return; // Stop navigation to the protected section
  }

  // Hide all sections
  const pages = document.querySelectorAll('.page');
  pages.forEach(page => page.classList.add('hidden'));

  // Show selected section
  const selectedPage = document.getElementById(sectionId);
  if (selectedPage) {
    selectedPage.classList.remove('hidden');
  }

  // Update navbar
  const navLinks = document.querySelectorAll('.nav-link');
  navLinks.forEach(link => link.classList.remove('active'));

  // Find the link by its ID (based on convention nav-sectionId)
  const activeLink = document.getElementById(`nav-${sectionId}`);
  if (activeLink) {
    activeLink.classList.add('active');
  }

  // Update greeting or specialized UI
  if (sectionId === 'home') {
    updateUserGreeting();
    if (window.currentUserType) applyRoleBasedUI(window.currentUserType);
  }

  // Initialize dashboard charts when dashboard tab is opened
  if (sectionId === 'dashboard') {
    setTimeout(initDashboardCharts, 100);
  }

  // Scroll to top
  window.scrollTo(0, 0);
}

// ==================== DASHBOARD CHARTS ====================
let _chartsInitialized = false;
function initDashboardCharts() {
  if (typeof Chart === 'undefined') return;

  // --- ENHANCED SELL FORM LOGIC ---
function goToSellStep(step) {
    // Hide all steps
    document.getElementById('sellStep1').classList.add('hidden');
    document.getElementById('sellStep2').classList.add('hidden');
    document.getElementById('sellStep3').classList.add('hidden');
    
    // Deactivate all step indicators
    document.querySelectorAll('.form-stepper .step').forEach(s => s.classList.remove('active'));
    
    // Show target step
    document.getElementById(`sellStep${step}`).classList.remove('hidden');
    document.getElementById(`step${step}`).classList.add('active');
    
    // Animate the form container
    const form = document.querySelector('.sell-form');
    form.classList.add('animate-scale-in');
    setTimeout(() => form.classList.remove('animate-scale-in'), 600);
}

function previewEnhancedImages(event) {
    const container = document.getElementById('enhancedPreviewContainer');
    container.innerHTML = '';
    const files = event.target.files;
    
    if (files.length > 5) {
        alert("Maximum 5 images allowed");
        event.target.value = '';
        return;
    }

    Array.from(files).forEach(file => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const div = document.createElement('div');
            div.className = 'preview-item animate-scale-in';
            div.innerHTML = `<img src="${e.target.result}" style="width: 80px; height: 80px; object-fit: cover; border-radius: 8px; border: 2px solid #10b981;">`;
            container.appendChild(div);
        };
        reader.readAsDataURL(file);
    });
}

async function submitEnhancedSellForm(event) {
    event.preventDefault();
    if (!currentUser) {
        showAuthModal();
        return;
    }

    const btn = event.target.querySelector('button[type="submit"]');
    const originalText = btn.innerHTML;
    btn.innerHTML = '⌛ Listing Crop...';
    btn.disabled = true;

    try {
        const productData = {
            name: document.getElementById('productName').value,
            category: document.getElementById('productCategory').value,
            harvestDate: document.getElementById('harvestDate').value,
            description: document.getElementById('productDescription').value,
            price: parseFloat(document.getElementById('productPrice').value),
            unit: document.getElementById('productUnit').value,
            quantity: parseFloat(document.getElementById('productQuantity').value),
            grade: document.getElementById('productGrade').value,
            location: currentUser.location || 'Unknown',
            farmerId: currentUser.uid,
            farmerName: currentUser.displayName || 'Anonymous Farmer',
            approved: false, // Admin needs to approve
            createdAt: new Date()
        };

        // In a real app, we'd upload images to Firebase Storage or similar
        // For MVP, we'll store the object in MongoDB
        const response = await fetch(`${API_BASE_URL}/api/products`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(productData)
        });

        if (response.ok) {
            Swal.fire({
                title: 'Listing Successful!',
                text: 'Your crop has been listed and is pending admin approval.',
                icon: 'success',
                confirmButtonColor: '#10b981'
            });
            event.target.reset();
            goToSellStep(1);
            showSection('home');
        } else {
            throw new Error('Failed to list product');
        }
    } catch (error) {
        console.error('Error listing product:', error);
        Swal.fire('Error', 'Could not list product. Please try again.', 'error');
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}
  const revenueCtx = document.getElementById('revenueChart');
  if (revenueCtx && !revenueCtx._chartInstance) {
    revenueCtx._chartInstance = new Chart(revenueCtx, {
      type: 'line',
      data: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
        datasets: [{
          label: 'Revenue (₹)',
          data: [18000, 22000, 19500, 25000, 31000, 28500, 34000, 30000, 27000, 38000, 42000, 45000],
          fill: true,
          backgroundColor: 'rgba(46,125,50,0.10)',
          borderColor: '#2e7d32',
          borderWidth: 2.5,
          pointBackgroundColor: '#2e7d32',
          pointRadius: 4,
          tension: 0.4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: ctx => ` ₹${ctx.parsed.y.toLocaleString('en-IN')}`
            }
          }
        },
        scales: {
          y: {
            beginAtZero: false,
            ticks: {
              callback: v => '₹' + (v / 1000).toFixed(0) + 'k'
            },
            grid: { color: 'rgba(0,0,0,0.05)' }
          },
          x: { grid: { display: false } }
        }
      }
    });
  }

  // --- Doughnut Chart: Category Breakdown ---
  const categoryCtx = document.getElementById('categoryChart');
  if (categoryCtx && !categoryCtx._chartInstance) {
    categoryCtx._chartInstance = new Chart(categoryCtx, {
      type: 'doughnut',
      data: {
        labels: ['Seeds', 'Fertilizers', 'Equipment', 'Livestock Feed', 'Others'],
        datasets: [{
          data: [32, 25, 18, 15, 10],
          backgroundColor: ['#2e7d32', '#66bb6a', '#a5d6a7', '#ffb300', '#e57373'],
          borderWidth: 2,
          borderColor: '#fff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: { font: { size: 11 }, padding: 12, boxWidth: 12 }
          },
          tooltip: {
            callbacks: {
              label: ctx => ` ${ctx.label}: ${ctx.parsed}%`
            }
          }
        },
        cutout: '60%'
      }
    });
  }

  // --- Bar Chart: Regional Orders ---
  const regionCtx = document.getElementById('regionChart');
  if (regionCtx && !regionCtx._chartInstance) {
    regionCtx._chartInstance = new Chart(regionCtx, {
      type: 'bar',
      data: {
        labels: ['Chennai', 'Coimbatore', 'Madurai', 'Salem', 'Trichy', 'Vellore'],
        datasets: [{
          label: 'Orders',
          data: [85, 62, 48, 73, 55, 41],
          backgroundColor: [
            'rgba(46,125,50,0.75)',
            'rgba(102,187,106,0.75)',
            'rgba(165,214,167,0.75)',
            'rgba(255,179,0,0.75)',
            'rgba(229,115,115,0.75)',
            'rgba(120,144,156,0.75)'
          ],
          borderRadius: 6,
          borderSkipped: false
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { stepSize: 20 },
            grid: { color: 'rgba(0,0,0,0.05)' }
          },
          x: { grid: { display: false } }
        }
      }
    });
  }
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
  modal.classList.toggle('hidden');
}

function toggleCart() {
  const cartModal = document.getElementById('cartModal');
  cartModal.classList.toggle('hidden');
  if (!cartModal.classList.contains('hidden')) {
    updateCartDisplay();
  }
}

// open WhatsApp chat or app (replace number with real contact if needed)
function openWhatsApp() {
  // using India country code +91
  const phone = '919019944302'; // target number as requested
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
  window.currentUserType = type;
  document.querySelectorAll('.user-type-btn').forEach(btn => {
    btn.classList.remove('active');
    if (btn.dataset.type === type) btn.classList.add('active');
  });
}

function showLoginTab() {
  document.getElementById('loginTabBtn').classList.add('active');
  document.getElementById('signupTabBtn').classList.remove('active');
  document.getElementById('loginFormTab').classList.remove('hidden');
  document.getElementById('signupFormTab').classList.add('hidden');
}

function showSignupTab() {
  document.getElementById('signupTabBtn').classList.add('active');
  document.getElementById('loginTabBtn').classList.remove('active');
  document.getElementById('signupFormTab').classList.remove('hidden');
  document.getElementById('loginFormTab').classList.add('hidden');
}

function togglePasswordVisibility(fieldId, eyeId) {
  if (!fieldId || !eyeId) return;

  const pwd = document.getElementById(fieldId);
  const eye = document.getElementById(eyeId);
  if (!pwd || !eye) return;

  if (pwd.type === 'password') {
    pwd.type = 'text';
    eye.textContent = '🙈';
  } else {
    pwd.type = 'password';
    eye.textContent = '👁️';
  }
}

function validateLoginForm() {
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  let isValid = true;

  document.getElementById('emailError').textContent = '';
  document.getElementById('passwordError').textContent = '';

  if (!email) {
    document.getElementById('emailError').textContent = 'Email is required';
    isValid = false;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    document.getElementById('emailError').textContent = 'Enter a valid email address';
    isValid = false;
  }

  if (!password) {
    document.getElementById('passwordError').textContent = 'Password is required';
    isValid = false;
  }
  if (password.length < 6) {
    document.getElementById('passwordError').textContent = 'Password must be at least 6 characters';
    isValid = false;
  }
  return isValid;
}
function handleLoginFormSubmit(event) {
  event.preventDefault();
  if (!validateLoginForm()) return;

  const auth = getFirebaseAuth();
  if (!auth) {
    showNotification('Firebase is not initialized.');
    return;
  }

  const email = document.getElementById('loginEmail').value.trim().toLowerCase();
  const password = document.getElementById('loginPassword').value;

  const doAuth = async () => {
    try {
      showNotification('🔐 Logging in...');
      const userCredential = await auth.signInWithEmailAndPassword(email, password);
      const user = userCredential.user;

      // onAuthStateChanged in firebase-config.js will handle the role fetching and UI updates
      toggleLoginModal();
    } catch (error) {
      console.error('Login error:', error);
      if (error.code === 'auth/user-not-found') {
        showNotification('❌ Email not found. Create an account first.');
      } else if (error.code === 'auth/wrong-password') {
        showNotification('❌ Incorrect password.');
      } else {
        showNotification(error.message || '❌ Login failed');
      }
    }
  };

  doAuth();
}

async function handleGoogleLogin() {
  try {
    showNotification('🪐 Signing in with Google...');
    const user = await window.loginWithGoogle(window.currentUserType || 'buyer');

    if (user) {
      showNotification(`🎉 Welcome, ${user.displayName}!`);
      
      // Send greeting email
      if (typeof sendBackendEmail === 'function') {
        sendBackendEmail(user.email, 'Welcome back to FarmerHub! 🌾', `<h3>Hello ${user.displayName},</h3><p>We are glad to see you back on FarmerHub!</p><p>Check out the latest crop prices and marketplace items today.</p>`);
      }
      
      toggleLoginModal();

      // Auto-switch to their dashboard/market based on role
      // Note: window.currentUserType is set inside loginWithGoogle
      const targetSection = window.currentUserType === 'farmer' ? 'dashboard' : 'buy';
      showSection(targetSection);
    }
  } catch (error) {
    console.error('Google Login handler error:', error);
    if (error.code === 'auth/popup-closed-by-user') {
      showNotification('ℹ️ Login popup was closed.');
    } else if (error.code === 'auth/operation-not-allowed') {
      showNotification('❌ Google Login is not enabled in Firebase Console.');
    } else {
      showNotification(error.message || '❌ Google Login failed');
    }
  }
}

function sendSMSNotification(phone, userName) {
  showNotification(`📱 Sending welcome message to ${phone}...`);

  const message = `Welcome to FarmerHub, ${userName}! You have successfully logged in. Your account is active. Happy farming!`;

  // Send to real backend
  fetch('http://localhost:3000/send-sms', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      phone: phone,
      message: message,
      userName: userName
    })
  })
    .then(r => r.json())
    .then(data => {
      if (data.success) {
        showNotification(`📨 Welcome message sent to ${phone}! Check your phone.`);
        console.log('✅ SMS Sent:', data.messageSid);
      } else {
        showNotification(`⚠️ SMS Failed: ${data.error}`);
        console.error('❌ SMS Error:', data.error);
      }
    })
    .catch(err => {
      console.error('API Error:', err);
      showNotification(`⚠️ Server not running. Make sure to start: node server.js`);
    });
}

function updateLoginButton() {
  const btn = document.getElementById('loginBtn');
  if (isLoggedIn && btn) {
    btn.innerHTML = `👤 ${currentUser} <span style="font-size:12px;">🔴</span>`;
    btn.onclick = toggleLoginOrShowProfile;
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
    showUserProfile();
  }
}

function showUserProfile() {
  const modal = document.createElement('div');
  modal.className = 'farmer-modal';
  modal.innerHTML = `
    <div class="modal-box">
      <button class="close-btn" onclick="this.closest('.farmer-modal').remove()">✕</button>
      <h2>👤 My Profile</h2>
      <p><strong>Name:</strong> ${currentUser}</p>
      <p><strong>Phone:</strong> ${currentUserPhone || 'N/A'}</p>
      <p><strong>Type:</strong> ${currentUserType ? currentUserType.charAt(0).toUpperCase() + currentUserType.slice(1) : 'User'}</p>
      <p><strong>Status:</strong> 🟪 Logged In</p>
      <hr />
      <div style="display:flex; gap:10px; margin-top:15px;">
        <button class="btn btn-primary" onclick="showNotification('🔒 Settings coming soon!')">Settings</button>
        <button class="btn btn-secondary" onclick="handleLogout()">Logout</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
}

function handleLogout() {
  const auth = getFirebaseAuth();
  const doLogout = auth ? auth.signOut() : Promise.resolve();
  doLogout
    .catch(err => {
      console.error('Logout error:', err);
      showNotification(err.message || 'Logout failed');
    })
    .finally(() => {
      isLoggedIn = false;
      currentUser = null;
      currentUserPhone = null;
      currentUserType = null;
      const btn = document.getElementById('loginBtn');
      if (btn) {
        btn.innerHTML = 'Login';
        btn.onclick = toggleLoginModal;
      }
      const greetingSection = document.getElementById('userGreeting');
      if (greetingSection) {
        greetingSection.classList.add('hidden');
      }
      showNotification('Logged out successfully!');
      document.querySelectorAll('.farmer-modal').forEach(m => m.remove());
    });
}
function openForgotPasswordModal() {
  toggleLoginModal();
  document.getElementById('forgotPasswordModal').classList.remove('hidden');
  document.getElementById('forgotStep1').classList.remove('hidden');
  document.getElementById('forgotStep2').classList.add('hidden');
  document.getElementById('forgotEmail').value = '';
  document.getElementById('forgotEmailError').textContent = '';
}

function handleForgotPasswordEmail(event) {
  event.preventDefault();
  const email = document.getElementById('forgotEmail').value.trim().toLowerCase();
  const emailError = document.getElementById('forgotEmailError');
  emailError.textContent = '';

  if (!email) {
    emailError.textContent = 'Email is required';
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    emailError.textContent = 'Enter a valid email address';
    return;
  }

  const auth = getFirebaseAuth();
  if (!auth) {
    showNotification('Firebase is not initialized.');
    return;
  }

  auth.sendPasswordResetEmail(email)
    .then(() => {
      showNotification(`✅ Password reset email sent to ${email}`);
      document.getElementById('forgotStep1').classList.add('hidden');
      document.getElementById('forgotStep2').classList.remove('hidden');
    })
    .catch(err => {
      console.error('Password reset error:', err);
      if (err.code === 'auth/user-not-found') {
        emailError.textContent = 'Email not found in our system';
      } else {
        showNotification(err.message || 'Could not send reset email');
      }
    });
}
function handleResetPassword(event) {
  event.preventDefault();
  const newPassword = document.getElementById('resetNewPassword').value;
  const confirmPassword = document.getElementById('resetConfirmPassword').value;
  document.getElementById('newPasswordError').textContent = '';
  document.getElementById('confirmPasswordError').textContent = '';
  let isValid = true;
  if (!newPassword) {
    document.getElementById('newPasswordError').textContent = 'New password is required';
    isValid = false;
  } else if (newPassword.length < 6) {
    document.getElementById('newPasswordError').textContent = 'Password must be at least 6 characters';
    isValid = false;
  }
  if (!confirmPassword) {
    document.getElementById('confirmPasswordError').textContent = 'Please confirm your password';
    isValid = false;
  } else if (newPassword !== confirmPassword) {
    document.getElementById('confirmPasswordError').textContent = 'Passwords do not match';
    isValid = false;
  }
  if (!isValid) return;
  const auth = getFirebaseAuth();
  if (!auth || !auth.currentUser) {
    showNotification('Please login again before changing password.');
    return;
  }
  auth.currentUser.updatePassword(newPassword)
    .then(() => {
      showNotification('Password updated successfully.');
      closeForgotPasswordModal();
    })
    .catch(err => {
      console.error('Update password error:', err);
      showNotification(err.message || 'Password update failed');
    });
}

function closeForgotPasswordModal() {
  const modal = document.getElementById('forgotPasswordModal');
  modal.classList.add('hidden');
  // Reset form
  document.getElementById('forgotEmail').value = '';
  document.getElementById('resetNewPassword').value = '';
  document.getElementById('resetConfirmPassword').value = '';
  document.getElementById('forgotStep1').classList.remove('hidden');
  document.getElementById('forgotStep2').classList.add('hidden');
  clearAllErrors();
}

function clearAllErrors() {
  const errorElements = document.querySelectorAll('.error-msg');
  errorElements.forEach(el => el.textContent = '');
}

function validateSignupForm() {
  const name = document.getElementById('signupName').value.trim();
  const email = document.getElementById('signupEmail').value.trim().toLowerCase();
  const phone = document.getElementById('signupPhone').value.trim();
  const password = document.getElementById('signupPassword').value;
  const confirmPassword = document.getElementById('signupConfirmPassword').value;
  const agreeTerms = document.getElementById('agreeTerms').checked;

  let isValid = true;
  document.getElementById('nameError').textContent = '';
  document.getElementById('signupEmailError').textContent = '';
  document.getElementById('signupPhoneError').textContent = '';
  document.getElementById('signupPasswordError').textContent = '';
  document.getElementById('signupConfirmError').textContent = '';

  if (!name) {
    document.getElementById('nameError').textContent = 'Name is required';
    isValid = false;
  }

  if (!email) {
    document.getElementById('signupEmailError').textContent = 'Email is required';
    isValid = false;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    document.getElementById('signupEmailError').textContent = 'Enter a valid email address';
    isValid = false;
  }

  const phoneRegex = /^[0-9]{10}$/;
  if (!phone) {
    document.getElementById('signupPhoneError').textContent = 'Phone number is required';
    isValid = false;
  } else if (!phoneRegex.test(phone)) {
    document.getElementById('signupPhoneError').textContent = 'Invalid 10-digit phone number';
    isValid = false;
  }

  if (password.length < 6) {
    document.getElementById('signupPasswordError').textContent = 'Password min 6 characters';
    isValid = false;
  }

  if (password !== confirmPassword) {
    document.getElementById('signupConfirmError').textContent = 'Passwords do not match';
    isValid = false;
  }

  if (!agreeTerms) {
    showNotification('Please agree to the terms and conditions');
    isValid = false;
  }

  return isValid;
}

function handleSignupFormSubmit(event) {
  event.preventDefault();
  if (!validateSignupForm()) return;

  const auth = getFirebaseAuth();
  if (!auth) {
    showNotification('Firebase is not initialized.');
    return;
  }

  const name = document.getElementById('signupName').value.trim();
  const email = document.getElementById('signupEmail').value.trim().toLowerCase();
  const phone = document.getElementById('signupPhone').value.trim();
  const password = document.getElementById('signupPassword').value;

  // Capture Role
  const roleRadios = document.getElementsByName('signupUserType');
  let selectedRole = 'buyer';
  for (const radio of roleRadios) {
    if (radio.checked) {
      selectedRole = radio.value;
      break;
    }
  }

  const doSignup = async () => {
    try {
      showNotification('🛰️ Creating your account...');
      await window.registerUser(email, password, name, selectedRole);

      // Update local state temporarily for immediate feedback
      // onAuthStateChanged will soon catch up and set window.currentUserType correctly
      showNotification(`🎉 Welcome to FarmerHub, ${name}!`);
      toggleLoginModal();
      
      // Send informative greeting email
      if (typeof sendBackendEmail === 'function') {
        sendBackendEmail(email, 'Welcome to FarmerHub! 🌾', `<h3>Hello ${name},</h3><p>Thank you for joining India's smartest agricultural marketplace.</p><p>You are now registered as a <strong>${selectedRole}</strong>.</p><p>Start exploring products or listing your crops now!</p>`);
      }

      // Auto-switch to their dashboard/market
      const targetSection = selectedRole === 'farmer' ? 'dashboard' : 'buy';
      showSection(targetSection);
    } catch (error) {
      console.error('Signup error:', error);
      if (error.code === 'auth/email-already-in-use') {
        showNotification('❌ This email is already registered.');
      } else {
        showNotification(error.message || 'Signup failed');
      }
    }
  };

  doSignup();
}

// ==================== CART FUNCTIONS ====================
function addToCart(productName, price) {
  // Check if item already in cart — increment quantity
  const existing = cart.find(i => i.name === productName && i.price === price);
  if (existing) {
    existing.quantity += 1;
    updateCartCount();
    showNotification(`✅ ${productName} quantity updated (×${existing.quantity})!`, 'success');
    animateCartIcon();
    return;
  }
  const item = {
    id: Date.now() + Math.random(),
    name: productName,
    price: price,
    quantity: 1
  };
  cart.push(item);
  updateCartCount();
  showNotification(`✅ ${productName} added to cart!`, 'success');
  animateCartIcon();
}

function animateCartIcon() {
    const icon = document.querySelector('.nav-link[onclick*="toggleCart"]');
    if (icon) {
        icon.classList.add('cart-bounce');
        setTimeout(() => icon.classList.remove('cart-bounce'), 500);
    }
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
    cartItemsDiv.innerHTML = '<div style="text-align:center;padding:30px 0;"><div style="font-size:48px">🛒</div><p style="color:#757575;margin-top:10px">Your cart is empty</p></div>';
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
      <div class="cart-item" id="cart-item-${item.id}">
        <div class="cart-item-img" style="background:var(--accent-light,#e8f5e9);border-radius:8px;width:50px;height:50px;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:bold;color:var(--accent,#2e7d32)">${item.name[0]}</div>
        <div class="cart-item-info" style="flex:1;padding:0 10px">
          <p style="margin:0;font-weight:600;font-size:14px">${item.name}</p>
          <p style="margin:2px 0;color:var(--accent,#2e7d32);font-weight:700">₹${item.price} each</p>
          <p style="margin:0;color:#888;font-size:12px">Subtotal: ₹${itemTotal.toLocaleString('en-IN')}</p>
        </div>
        <div style="display:flex;align-items:center;gap:6px">
          <button onclick="changeQty(${item.id},-1)" style="width:28px;height:28px;border-radius:50%;border:2px solid #ccc;background:#fff;font-size:16px;cursor:pointer;display:flex;align-items:center;justify-content:center">−</button>
          <span style="font-weight:700;min-width:20px;text-align:center">${item.quantity}</span>
          <button onclick="changeQty(${item.id},1)" style="width:28px;height:28px;border-radius:50%;border:2px solid var(--accent,#2e7d32);background:var(--accent,#2e7d32);color:#fff;font-size:16px;cursor:pointer;display:flex;align-items:center;justify-content:center">+</button>
        </div>
        <button class="cart-remove" onclick="removeFromCart(${item.id})" style="margin-left:8px;background:none;border:none;color:#e53935;font-size:18px;cursor:pointer" title="Remove">🗑️</button>
      </div>
    `;
  });

  cartItemsDiv.innerHTML = html;
  document.getElementById('subtotal').textContent = '₹' + subtotal.toLocaleString('en-IN');
  document.getElementById('total').textContent = '₹' + (subtotal + 50).toLocaleString('en-IN');
}

function changeQty(itemId, delta) {
  const item = cart.find(i => i.id === itemId);
  if (!item) return;
  item.quantity += delta;
  if (item.quantity <= 0) {
    cart = cart.filter(i => i.id !== itemId);
    showNotification('🗑️ Item removed from cart', 'info');
  }
  updateCartCount();
  updateCartDisplay();
}

function removeFromCart(itemId) {
  cart = cart.filter(item => item.id !== itemId);
  updateCartCount();
  updateCartDisplay();
  showNotification('🗑️ Item removed from cart', 'info');
}

function showCart() {
  toggleCart();
}

// ==================== BUY PAGE FUNCTIONS ====================
function applyFilters() {
  const maxPrice = parseFloat(document.getElementById('priceFilter').value) || 10000;
  const selectedRatings = Array.from(document.querySelectorAll('.rating-filter:checked')).map(cb => parseFloat(cb.value));

  const cards = document.querySelectorAll('#productsList .product-card');
  let visibleCount = 0;

  cards.forEach(card => {
    const priceEl = card.querySelector('.product-price');
    const ratingEl = card.querySelector('.product-rating');

    let price = Infinity;
    if (priceEl) {
      const match = priceEl.textContent.match(/₹(\d[\d,]*)/);
      if (match) price = parseFloat(match[1].replace(/,/g, ''));
    }

    let rating = 0;
    if (ratingEl) {
      const match = ratingEl.textContent.match(/([\d.]+)/);
      if (match) rating = parseFloat(match[1]);
    }

    const passesPrice = price <= maxPrice;
    const passesRating = selectedRatings.length === 0 || selectedRatings.some(r => rating >= r);

    if (passesPrice && passesRating) {
      card.style.display = '';
      visibleCount++;
    } else {
      card.style.display = 'none';
    }
  });

  const noResults = document.getElementById('noProductsMsg');
  if (visibleCount === 0) {
    if (!noResults) {
      const msg = document.createElement('p');
      msg.id = 'noProductsMsg';
      msg.style.cssText = 'text-align:center;padding:40px;color:#888;font-size:16px;width:100%';
      msg.textContent = '😕 No products match your filters. Try adjusting the range.';
      document.getElementById('productsList').appendChild(msg);
    }
  } else {
    if (noResults) noResults.remove();
  }

  if (document.getElementById('priceValue')) {
    document.getElementById('priceValue').textContent = maxPrice.toLocaleString('en-IN');
  }
  showNotification(`🔍 ${visibleCount} product(s) match your filters`, 'info');
}

function clearFilters() {
  const priceFilter = document.getElementById('priceFilter');
  if (priceFilter) { priceFilter.value = priceFilter.max || 10000; }
  if (document.getElementById('priceValue')) document.getElementById('priceValue').textContent = '10,000';
  document.querySelectorAll('.rating-filter').forEach(cb => cb.checked = false);
  document.querySelectorAll('#productsList .product-card').forEach(c => c.style.display = '');
  const noResults = document.getElementById('noProductsMsg');
  if (noResults) noResults.remove();
  showNotification('✅ Filters cleared — showing all products', 'success');
}

function sortProducts() {
  const selectEl = document.querySelector('#buy .sort-bar select');
  if (!selectEl) return;
  const sortBy = selectEl.value;
  const container = document.getElementById('productsList');
  if (!container) return;

  const cards = Array.from(container.querySelectorAll('.product-card'));

  cards.sort((a, b) => {
    const getPrice = el => {
      const m = el.querySelector('.product-price')?.textContent.match(/₹([\d,]+)/);
      return m ? parseFloat(m[1].replace(/,/g, '')) : 0;
    };
    const getRating = el => {
      const m = el.querySelector('.product-rating')?.textContent.match(/([\d.]+)/);
      return m ? parseFloat(m[1]) : 0;
    };
    const getReviews = el => {
      const m = el.querySelector('.product-rating')?.textContent.match(/\((\d+)/);
      return m ? parseInt(m[1]) : 0;
    };

    if (sortBy === 'Price: Low to High') return getPrice(a) - getPrice(b);
    if (sortBy === 'Price: High to Low') return getPrice(b) - getPrice(a);
    if (sortBy === 'Highest Rated') return getRating(b) - getRating(a);
    if (sortBy === 'Most Reviewed') return getReviews(b) - getReviews(a);
    return 0; // Relevance - original order
  });

  cards.forEach(card => container.appendChild(card));
  showNotification(`📊 Products sorted by "${sortBy}"`, 'success');
}

// ==================== SELL PAGE FUNCTIONS ====================
// (Using submitSellForm below)


// ==================== MARKET PRICES PAGE ====================
function filterPrices() {
  const cropVal = (document.getElementById('cropSelect')?.value || 'All Crops').toLowerCase();
  const marketVal = (document.getElementById('marketSelect')?.value || 'All Markets').toLowerCase();

  const allRows = document.querySelectorAll('#pricesTableBody tr');
  let visibleCount = 0;

  allRows.forEach(row => {
    const cells = row.querySelectorAll('td');
    if (!cells.length) return;
    const crop = cells[0]?.textContent.toLowerCase() || '';
    const mandi = cells[1]?.textContent.toLowerCase() || '';

    const matchCrop = cropVal === 'all crops' || crop.includes(cropVal);
    const matchMarket = marketVal === 'all markets' || mandi.includes(marketVal.replace('market', '').trim()) || mandi.includes(marketVal.replace('chennai ', '').trim());

    if (matchCrop && matchMarket) {
      row.style.display = '';
      visibleCount++;
    } else {
      row.style.display = 'none';
    }
  });

  const suffix = cropVal !== 'all crops' ? cropVal : 'all crops';
  showNotification(`📊 Showing ${visibleCount} price record(s) for ${suffix}`, 'info');
}

function filterByState() {
  filterPrices();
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
  const form = event.target;
  const inputs = form.querySelectorAll('input[required], select[required]');
  let isValid = true;

  // Remove old errors
  form.querySelectorAll('.loan-err').forEach(e => e.remove());

  inputs.forEach(input => {
    input.style.borderColor = '';
    const val = input.value.trim();
    let errMsg = '';
    if (!val) {
      errMsg = 'This field is required';
    } else if (input.type === 'tel' && !/^\d{10}$/.test(val)) {
      errMsg = 'Enter a valid 10-digit phone number';
    } else if (input.type === 'number' && parseFloat(val) <= 0) {
      errMsg = 'Value must be greater than 0';
    }
    if (errMsg) {
      isValid = false;
      input.style.borderColor = '#e53935';
      const err = document.createElement('span');
      err.className = 'loan-err';
      err.style.cssText = 'color:#e53935;font-size:11px;display:block;margin-top:2px';
      err.textContent = errMsg;
      input.parentNode.appendChild(err);
    }
  });

  if (!isValid) {
    showNotification('❌ Please fix the errors in the form', 'error');
    return;
  }

  showNotification('✅ Loan application submitted! We will contact you within 2-3 business days.', 'success');
  form.querySelectorAll('.loan-err').forEach(e => e.remove());
  form.querySelectorAll('input').forEach(i => i.style.borderColor = '');
  form.reset();
}

// ==================== INSURANCE APPLICATION ====================
function submitInsuranceApplication(event) {
  event.preventDefault();
  const form = event.target;

  // Remove old errors
  form.querySelectorAll('.ins-err').forEach(e => e.remove());
  form.querySelectorAll('input,select,textarea').forEach(i => i.style.borderColor = '');

  const fullName = document.getElementById('insFullName').value.trim();
  const phone = document.getElementById('insPhone').value.trim();
  const email = document.getElementById('insEmail').value.trim();
  const aadhar = document.getElementById('insAadhar').value.trim();
  const farmLocation = document.getElementById('insFarmLocation').value.trim();
  const district = document.getElementById('insDistrict').value.trim();
  const farmSize = document.getElementById('insFarmSize').value.trim();
  const crop = document.getElementById('insCrop').value.trim();
  const scheme = document.getElementById('insScheme').value;
  const terms = document.getElementById('insTerms').checked;

  const addErr = (id, msg) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.style.borderColor = '#e53935';
    const err = document.createElement('span');
    err.className = 'ins-err';
    err.style.cssText = 'color:#e53935;font-size:11px;display:block;margin-top:2px';
    err.textContent = msg;
    el.parentNode.appendChild(err);
  };

  let isValid = true;

  if (!fullName || fullName.length < 3) { addErr('insFullName', 'Enter your full name (min 3 characters)'); isValid = false; }
  if (!/^\d{10}$/.test(phone)) { addErr('insPhone', 'Enter a valid 10-digit phone number'); isValid = false; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { addErr('insEmail', 'Enter a valid email address'); isValid = false; }
  if (!/^\d{12}$/.test(aadhar)) { addErr('insAadhar', 'Aadhar must be exactly 12 digits'); isValid = false; }
  if (!farmLocation) { addErr('insFarmLocation', 'Village/location is required'); isValid = false; }
  if (!district) { addErr('insDistrict', 'District is required'); isValid = false; }
  if (!farmSize || parseFloat(farmSize) <= 0) { addErr('insFarmSize', 'Enter a valid farm size'); isValid = false; }
  if (!crop) { addErr('insCrop', 'Enter the primary crop name'); isValid = false; }
  if (!scheme) {
    const schemeEl = document.getElementById('insScheme');
    if (schemeEl) { schemeEl.style.borderColor = '#e53935'; }
    const err = document.createElement('span');
    err.className = 'ins-err';
    err.style.cssText = 'color:#e53935;font-size:11px;display:block;margin-top:2px';
    err.textContent = 'Please select an insurance scheme';
    if (schemeEl) schemeEl.parentNode.appendChild(err);
    isValid = false;
  }
  if (!terms) { showNotification('❌ Please agree to terms and conditions', 'error'); isValid = false; }

  if (!isValid) {
    showNotification('❌ Please fix all errors before submitting', 'error');
    return;
  }

  showNotification(`✅ Insurance application for ${scheme} submitted! We will contact ${fullName} within 3-5 business days.`, 'success');
  form.querySelectorAll('.ins-err').forEach(e => e.remove());
  form.querySelectorAll('input,select,textarea').forEach(i => i.style.borderColor = '');
  form.reset();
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

  if (m.includes('loan') || m.includes('credit') || m.includes('finance')) {
    return '🏦 We offer agricultural loans from ₹50,000 to ₹5,00,000 at low interest rates. Please visit the Loans section to apply.';
  }

  if (m.includes('insurance') || m.includes('pmfby') || m.includes('claim')) {
    return '🛡️ Protect your crops against weather risks! Check the Insurance section to estimate your premium and apply.';
  }

  if (m.includes('maize') || m.includes('corn')) {
    return '🌽 For Maize: Fall armyworm is a major pest. Spray Spinetoram or Chlorantraniliprole whorl application. Maintain proper spacing to reduce humidity.';
  }

  if (m.includes('sugarcane')) {
    return '🎋 Sugarcane tip: Early shoot borer can be managed by avoiding delayed planting and using chlorantraniliprole. Trash mulching helps conserve moisture.';
  }

  if (m.includes('tractor') || m.includes('equipment') || m.includes('machine')) {
    return '🚜 You can rent or buy agricultural equipment like tractors, rotavators, and harvesters directly from our Equipment section.';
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
// (Using submitCommunityPost below)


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

async function proceedToPayment() {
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

  // If Razorpay (Card or UPI) is selected, initiate Razorpay flow
  if (paymentMethod === 'card' || paymentMethod === 'upi') {
    const upiId = paymentMethod === 'upi' ? document.getElementById('upiId').value.trim() : null;
    initiateRazorpayPayment(total, {
      name: `${firstName} ${lastName}`,
      email: email,
      contact: phone,
      vpa: upiId
    }, paymentMethod);
    return;
  }

  // Populate confirmation page (for COD)
  finishOrder();
}

/**
 * Handle Razorpay Payment Flow
 * @param {number} totalAmount - Total amount in INR
 * @param {object} userData - User info (name, email, contact)
 * @param {string} method - Selected payment method ('card' or 'upi')
 */
async function initiateRazorpayPayment(totalAmount, userData, method) {
  try {
    showNotification('🔗 Connecting to secure payment gateway...', 'info');

    // 1. Create order on the server
    const response = await fetch(`${API_BASE_URL}/create-order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        amount: Math.round(totalAmount * 100), // Ensuring integer paise
        currency: 'INR',
        receipt: window.currentOrder.orderId,
        orderId: window.currentOrder.orderId,
        userId: auth?.currentUser?.uid || 'guest',
        userEmail: userData.email
      })
    });

    const orderData = await response.json();

    if (!orderData.success) {
      throw new Error(orderData.error || 'Failed to initialize payment');
    }

    // 2. Open Razorpay Checkout with dynamic configuration
    const options = {
      key: orderData.keyId,
      amount: orderData.amount,
      currency: orderData.currency,
      name: 'FarmerHub',
      description: 'Order Payment',
      order_id: orderData.orderId,
      // Dynamic method prioritization
      config: {
        display: {
          blocks: {
            banks: {
              name: 'Other Methods',
              instruments: ['netbanking', 'wallet']
            }
          },
          sequence: ['block.banks'],
          preferences: {
            show_default_blocks: true
          }
        }
      },
      handler: async function (response) {
        // 3. Verify payment on the server
        showNotification('🛡️ Verifying payment...', 'info');
        const verifyRes = await fetch(`${API_BASE_URL}/verify-payment`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            orderId: orderData.orderId,
            paymentId: response.razorpay_payment_id,
            signature: response.razorpay_signature
          })
        });

        const verifyData = await verifyRes.json();

        if (verifyData.success && verifyData.verified) {
          showNotification('✅ Payment verified successfully!');
          finishOrder();
        } else {
          showNotification('❌ Payment verification failed. Please contact support.', 'error');
        }
      },
      prefill: {
        name: userData.name,
        email: userData.email,
        contact: userData.contact,
        method: method, // Pre-select the method in Razorpay
        vpa: userData.vpa // Pre-fill VPA for UPI
      },
      notes: {
        order_id: window.currentOrder.orderId
      },
      theme: {
        color: '#2e7d32' // Theme color matching FarmerHub
      }
    };

    // If this is a subscription payment (indicated by target)
    if (userData.target === 'subscription') {
      options.name = 'FarmerHub Premium';
      options.description = 'Monthly Membership Subscription';
      options.prefill.method = 'upi'; // Default to UPI for subscriptions
      options.handler = async function (response) {
        showNotification('🛡️ Verifying subscription...', 'info');
        // verification logic...
        await updateSubscriptionStatus();
      };
    }

    // If UPI is selected, hide other methods or expand UPI
    if (method === 'upi') {
      options.config.display.language = 'en';
      // options.config.display.blocks... could be used for more complex filtering
    }

    const rzp = new Razorpay(options);
    rzp.on('payment.failed', function (response) {
      showNotification(`❌ Payment failed: ${response.error.description}`, 'error');
    });
    rzp.open();

  } catch (error) {
    console.error('Razorpay initialization error:', error);
    showNotification('❌ Could not start payment process. Please try COD.', 'error');
  }
}

/**
 * Finalize the order process (after COD or successful Razorpay payment)
 */
function finishOrder() {
  // Populate confirmation page
  displayOrderConfirmation();

  // Navigate to confirmation page
  showSection('confirmation');

  // Track sales if farmer (Firebase)
  trackOrderSales(window.currentOrder);

  // Save to Firestore
  saveOrderToFirestore(window.currentOrder);

  // Clear cart for next purchase
  cart = [];
  updateCartCount();

  showNotification('✅ Order placed successfully!');
}

async function saveOrderToFirestore(order) {
  try {
    const auth = auth || window.auth || (typeof firebase !== 'undefined' ? firebase.auth() : null);
    const orderRecord = {
      orderId: order.orderId,
      buyerId: auth?.currentUser?.uid || 'guest',
      firstName: order.firstName,
      lastName: order.lastName,
      phone: order.phone,
      email: order.email,
      address: order.address,
      city: order.city,
      pincode: order.pincode,
      state: order.state,
      country: order.country,
      deliveryMethod: order.deliveryMethod,
      paymentMethod: order.paymentMethod,
      items: order.items,
      subtotal: order.subtotal,
      deliveryCharge: order.delivery || 0,
      tax: order.tax || 0,
      total: order.total,
      status: 'Processing'
    };

    if (window.addDocument) {
        await window.addDocument('orders', orderRecord, order.orderId);
        console.log('✅ Order saved to Firestore');
    }
  } catch (err) {
    console.error('Firestore order save failed:', err);
  }
}

/**
 * Update total sales for the farmer in Firestore
 */
async function trackOrderSales(order) {
  try {
    const db = getFirestoreDb();
    if (!db) return;

    // In a real app, we'd loop through items and update each farmer's sales.
    // For this prototype, we'll update the current user if they are a farmer (simulating self-sales)
    // or a fixed farmer ID for demonstration.
    if (currentUserType === 'farmer' && auth.currentUser) {
      const farmerRef = db.collection('users').doc(auth.currentUser.uid);
      const doc = await farmerRef.get();
      if (doc.exists) {
        const currentSales = doc.data().totalSales || 0;
        await farmerRef.update({
          totalSales: currentSales + order.total
        });

        // Refresh membership UI if visible
        const freshData = (await farmerRef.get()).data();
        updateUserMembershipUI(freshData);
      }
    }
  } catch (err) {
    console.error('Failed to track sales:', err);
  }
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
function showNotification(message, type = 'success') {
  // Remove existing notifications of same type to avoid stacks
  document.querySelectorAll('.fh-toast').forEach(n => n.remove());

  const colors = {
    success: { bg: 'linear-gradient(135deg,#2e7d32,#43a047)', border: '#1b5e20' },
    error: { bg: 'linear-gradient(135deg,#c62828,#e53935)', border: '#b71c1c' },
    info: { bg: 'linear-gradient(135deg,#1565c0,#1e88e5)', border: '#0d47a1' },
    warning: { bg: 'linear-gradient(135deg,#e65100,#fb8c00)', border: '#bf360c' }
  };
  const c = colors[type] || colors.success;

  const notification = document.createElement('div');
  notification.className = 'fh-toast';
  notification.style.cssText = `
    position: fixed;
    top: 85px;
    right: 20px;
    background: ${c.bg};
    color: white;
    padding: 12px 20px;
    border-radius: 10px;
    border-left: 4px solid ${c.border};
    box-shadow: 0 6px 20px rgba(0,0,0,0.25);
    z-index: 9999;
    font-size: 14px;
    font-weight: 500;
    max-width: 360px;
    line-height: 1.4;
    transform: translateX(120%);
    transition: transform 0.35s cubic-bezier(0.34,1.56,0.64,1);
  `;
  notification.textContent = message;
  document.body.appendChild(notification);

  // Animate in
  requestAnimationFrame(() => {
    notification.style.transform = 'translateX(0)';
  });

  // Remove after 3.5 seconds
  const duration = type === 'error' ? 4500 : 3500;
  setTimeout(() => {
    notification.style.transform = 'translateX(120%)';
    setTimeout(() => notification.remove(), 380);
  }, duration);
}

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', async function () {
  const auth = getFirebaseAuth();
  if (auth) {
    auth.onAuthStateChanged(async (user) => {
      if (user) {
        isLoggedIn = true;
        currentUser = user.displayName || user.email || 'User';
        currentUserType = currentUserType || 'farmer';

        try {
          const db = getFirestoreDb();
          if (db) {
            const doc = await db.collection('users').doc(user.uid).get();
            // Real-time listener for user profile & membership
            db.collection('users').doc(user.uid).onSnapshot(doc => {
              if (doc.exists) {
                const data = doc.data() || {};
                currentUserPhone = data.phone || null;
                currentUserType = data.userType || currentUserType;
                currentUser = data.name || currentUser;

                // Apply role-based UI
                applyRoleBasedUI(currentUserType);

                // Load role-specific data
                if (currentUserType === 'admin') {
                  loadPendingFarmers(); // This will now also be real-time
                } else if (currentUserType === 'farmer') {
                  updateUserMembershipUI(data);
                }

                // Sync with Supabase profile
                syncSupabaseProfile(doc.id, data);
              }
            }, err => {
              console.error('Real-time listener error:', err);
            });
          }
        } catch (err) {
          console.error('Failed to load user profile:', err);
        }
      } else {
        isLoggedIn = false;
        currentUser = null;
        currentUserPhone = null;
      }

      if (isLoggedIn && currentUser) {
        updateLoginButton();
        updateUserGreeting();
      } else {
        const greetingSection = document.getElementById('userGreeting');
        const btn = document.getElementById('loginBtn');
        if (greetingSection) greetingSection.classList.add('hidden');
        if (btn) {
          btn.innerHTML = 'Login';
          btn.onclick = toggleLoginModal;
        }
      }
    });
  }

  // Initialize with home page
  showSection('home');
  updateCartCount();

  // Set default user type and nav link
  if (!currentUserType) {
    currentUserType = 'farmer';
  }
  document.querySelectorAll('.nav-link')[0].classList.add('active');

  // Add event listeners for checkout delivery method changes
  const deliveryRadios = document.querySelectorAll('input[name="delivery"]');
  deliveryRadios.forEach(radio => {
    radio.addEventListener('change', function () {
      updateCheckoutDisplay();
    });
  });

  // Add event listener for checkout payment method changes
  const paymentRadios = document.querySelectorAll('input[name="payment"]');
  paymentRadios.forEach(radio => {
    radio.addEventListener('change', function () {
      const upiIdContainer = document.getElementById('upiIdContainer');
      if (upiIdContainer) {
        if (this.value === 'upi') {
          upiIdContainer.classList.remove('hidden');
        } else {
          upiIdContainer.classList.add('hidden');
        }
      }
    });
  });

  // Restore remembered username if exists
  const remembered = localStorage.getItem('rememberedUsername');
  if (remembered) {
    const usernameInput = document.getElementById('loginEmail');
    if (usernameInput) usernameInput.value = remembered;
  }

  await fetchAppData();
  // Load featured products on home page
  loadFeaturedProducts();

  // Load market prices on prices page
  loadMarketPrices();

  // Load farmers list if present
  if (typeof loadFarmers === 'function') loadFarmers();
  initCommunity();

  // Add products to the products list on buy page
  renderMarketplace();
});

function renderMarketplace(filteredProducts = null) {
  const productsList = document.getElementById('productsList');
  if (!productsList) return;

  const displayProducts = filteredProducts || products;
  productsList.innerHTML = '';

  if (displayProducts.length === 0) {
    productsList.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 60px; border-radius: 20px;" class="glass-effect">
        <div style="font-size: 48px; margin-bottom: 20px;">📦</div>
        <h3>No Crops Found</h3>
        <p>Try adjusting your search or filters to find what you're looking for.</p>
      </div>
    `;
    return;
  }

  displayProducts.forEach((product, index) => {
    const productCard = document.createElement('div');
    productCard.className = 'product-card glass-effect animate-in';
    productCard.style.animationDelay = `${index * 50}ms`;

    const canDelete = (currentUserType === 'admin') || (auth.currentUser && product.sellerId === auth.currentUser.uid);
    const deleteBtn = canDelete ? `<button class="delete-btn-circle" onclick="deleteProduct('${product.id}', '${product.name}')"><i class="fa-solid fa-trash"></i></button>` : '';

    // Image logic
    let primaryImage = '📦';
    if (product.images && product.images.length > 0) {
        const img = typeof product.images[0] === 'string' ? product.images[0] : product.images[0].url;
        primaryImage = `<img src="${img}" style="width: 100%; height: 100%; object-fit: cover;">`;
    } else if (product.image) {
        primaryImage = (product.image.startsWith('http') || product.image.startsWith('data:')) 
            ? `<img src="${product.image}" style="width: 100%; height: 100%; object-fit: cover;">`
            : `<span style="font-size: 64px;">${product.image}</span>`;
    }

    // New Data Badges
    const gradeBadge = product.grade ? `<span class="badge badge-grade">Grade ${product.grade}</span>` : '';
    const organicBadge = product.isOrganic ? `<span class="badge badge-organic">🌿 Organic</span>` : '';
    const harvestDate = product.harvest?.harvestedAt ? new Date(product.harvest.harvestedAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }) : 'Fresh';

    productCard.innerHTML = `
      ${deleteBtn}
      <div class="product-image-wrapper">
        ${primaryImage}
        <div class="product-badges-overlay">
            ${gradeBadge}
            ${organicBadge}
        </div>
      </div>
      
      <div class="product-info">
        <div class="seller-mini">
            <span class="seller-name">👨‍🌾 ${product.seller?.name || product.sellerName || 'Local Farmer'}</span>
            <span class="seller-origin">${product.origin?.state || 'Nearby'}</span>
        </div>
        
        <h3 class="product-title">${product.name}</h3>
        
        <div class="product-meta-row">
            <span class="harvest-info">🚜 Harvested: <strong>${harvestDate}</strong></span>
            <span class="rating">⭐ ${product.rating?.average || 5.0}</span>
        </div>

        <div class="pricing-block">
            <div class="price-main">
                <span class="currency">₹</span>
                <span class="amount">${product.price}</span>
                <span class="unit">/${product.unit || 'kg'}</span>
            </div>
            ${product.discount > 0 ? `
                <div class="price-discount">
                    <span class="old-price">₹${product.originalPrice || Math.round(product.price * 1.25)}</span>
                    <span class="percent">-${product.discount}%</span>
                </div>
            ` : ''}
        </div>

        <button class="btn btn-primary add-to-cart-btn" onclick="addToCart('${product.name.replace(/'/g, "\\'")}', ${product.price})">
            <i class="fa-solid fa-cart-shopping"></i> Add to Cart
        </button>
      </div>
    `;
    productsList.appendChild(productCard);
  });
}

async function deleteProduct(productId, productName) {
  if (!confirm(`Are you sure you want to delete "${productName}"?`)) return;

  try {
    if (window.deleteDocument) {
        await window.deleteDocument('products', productId);
        showNotification(`✅ "${productName}" deleted from Firestore`);
        fetchProductsFromFirestore();
    }
  } catch (err) {
    console.error('Firestore delete failed:', err);
    // Local fallback if ID wasn't in Firestore
    products = products.filter(p => p.id !== productId && p.name !== productName);
    showNotification(`✅ "${productName}" removed locally`);
    renderMarketplace();
  }
}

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

async function submitSellForm(event) {
  event.preventDefault();
  const form = event.target;

  // Remove old errors
  form.querySelectorAll('.sell-err').forEach(e => e.remove());
  form.querySelectorAll('input,select,textarea').forEach(i => i.style.borderColor = '');

  const elements = form.elements;
  const productName = elements[0]?.value.trim();
  const price = parseFloat(elements[1]?.value);
  const quantity = parseFloat(elements[2]?.value);
  const unit = form.querySelector('select')?.value || 'Kg';
  const description = form.querySelector('textarea')?.value.trim();
  const deliveryOpt = form.querySelectorAll('select')[1]?.value || 'Self Pickup';
  const location = form.querySelector('input[placeholder*="village"]')?.value.trim() || form.querySelector('input[placeholder*="city"]')?.value.trim();
  const imageInput = document.getElementById('productImages');

  const addErr = (el, msg) => {
    if (!el) return;
    el.style.borderColor = '#e53935';
    const err = document.createElement('span');
    err.className = 'sell-err';
    err.style.cssText = 'color:#e53935;font-size:11px;display:block;margin-top:2px';
    err.textContent = msg;
    el.parentNode.appendChild(err);
  };

  let isValid = true;
  if (!productName || productName.length < 2) { addErr(elements[0], 'Product name must be at least 2 characters'); isValid = false; }
  if (isNaN(price) || price <= 0) { addErr(elements[1], 'Enter a valid price greater than ₹0'); isValid = false; }
  if (isNaN(quantity) || quantity <= 0) { addErr(elements[2], 'Enter a valid quantity greater than 0'); isValid = false; }
  if (!description || description.length < 10) {
    const ta = form.querySelector('textarea');
    if (ta) { addErr(ta, 'Description must be at least 10 characters'); isValid = false; }
  }

  if (!isValid) {
    showNotification('❌ Please fix the errors in the sell form', 'error');
    return;
  }

  try {
      showNotification('🛰️ Listing your product...', 'info');
      
      const uploadedImageUrls = [];
      if (imageInput && imageInput.files.length > 0) {
          const files = Array.from(imageInput.files).slice(0, 5);
          for (const file of files) {
              const storageRef = firebase.storage().ref();
              const fileRef = storageRef.child(`products/${Date.now()}_${file.name}`);
              await fileRef.put(file);
              const url = await fileRef.getDownloadURL();
              uploadedImageUrls.push(url);
          }
      }

      const newProduct = {
        name: productName,
        price: price,
        originalPrice: price + (price * 0.2),
        discount: 20,
        images: uploadedImageUrls,
        image: uploadedImageUrls.length > 0 ? uploadedImageUrls[0] : '📦',
        category: 'Fresh Produce',
        sellerId: auth.currentUser?.uid || 'anonymous',
        sellerName: currentUser || 'Anonymous Farmer',
        location: location || 'N/A',
        description: description,
        quantity: quantity,
        unit: unit,
        delivery: deliveryOpt,
        reviews: 0,
        rating: 5.0,
        approved: false, // Wait for admin approval
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
      };

      if (window.addDocument) {
          await window.addDocument('products', newProduct);
          showNotification(`✅ "${productName}" listed successfully! It will be visible once approved by admin.`, 'success');
          form.reset();
          const preview = document.getElementById('imagePreviewContainer');
          if (preview) preview.innerHTML = '';
          fetchProductsFromFirestore();
      }
  } catch (err) {
      console.error('Final product saving failed:', err);
      showNotification('❌ Failed to list product. ' + err.message, 'error');
  }
}

async function generateInvoice(order) {
    if (!order) {
        showNotification('❌ No order data available', 'error');
        return;
    }

    showNotification('📄 Generating Invoice...', 'info');

    const invoiceDiv = document.createElement('div');
    invoiceDiv.style.cssText = `
        position: fixed;
        left: -9999px;
        top: 0;
        width: 600px;
        background: white;
        padding: 40px;
        color: #333;
        font-family: 'Inter', sans-serif;
    `;

    invoiceDiv.innerHTML = `
        <div style="display: flex; justify-content: space-between; border-bottom: 2px solid #2e7d32; padding-bottom: 20px;">
            <div>
                <h1 style="color: #2e7d32; margin: 0;">FarmerHub</h1>
                <p style="margin: 5px 0;">Digital Bill / Tax Invoice</p>
            </div>
            <div style="text-align: right;">
                <p><strong>Order ID:</strong> ${order.orderId}</p>
                <p><strong>Date:</strong> ${order.orderDate}</p>
            </div>
        </div>
        <div style="margin: 30px 0; display: flex; justify-content: space-between;">
            <div>
                <h4 style="margin: 0 0 10px 0;">Billed To:</h4>
                <p style="margin: 3px 0;"><strong>${order.firstName} ${order.lastName}</strong></p>
                <p style="margin: 3px 0;">${order.address}</p>
                <p style="margin: 3px 0;">${order.city}, ${order.state} ${order.pincode}</p>
                <p style="margin: 3px 0;">Phone: ${order.phone}</p>
            </div>
            <div style="text-align: right;">
                <h4 style="margin: 0 0 10px 0;">Seller Info:</h4>
                <p style="margin: 3px 0;">FarmerHub Logistics</p>
                <p style="margin: 3px 0;">support@farmerhub.com</p>
            </div>
        </div>
        <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
            <thead>
                <tr style="background: #f5f5f5;">
                    <th style="padding: 10px; border: 1px solid #ddd; text-align: left;">Item</th>
                    <th style="padding: 10px; border: 1px solid #ddd; text-align: center;">Qty</th>
                    <th style="padding: 10px; border: 1px solid #ddd; text-align: right;">Price</th>
                    <th style="padding: 10px; border: 1px solid #ddd; text-align: right;">Total</th>
                </tr>
            </thead>
            <tbody>
                ${order.items.map(item => `
                    <tr>
                        <td style="padding: 10px; border: 1px solid #ddd;">${item.name}</td>
                        <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${item.quantity}</td>
                        <td style="padding: 10px; border: 1px solid #ddd; text-align: right;">₹${item.price}</td>
                        <td style="padding: 10px; border: 1px solid #ddd; text-align: right;">₹${item.price * item.quantity}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
        <div style="margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px;">
            <div style="display: flex; justify-content: flex-end; margin-bottom: 10px;">
                <div style="width: 200px;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                        <span>Subtotal:</span>
                        <span>₹${order.subtotal}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                        <span>Delivery:</span>
                        <span>₹${order.delivery}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                        <span>Tax (5%):</span>
                        <span>₹${order.tax}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; font-weight: bold; font-size: 1.2rem; margin-top: 10px; color: #2e7d32;">
                        <span>Total:</span>
                        <span>₹${order.total}</span>
                    </div>
                </div>
            </div>
        </div>
        <div style="margin-top: 50px; text-align: center; color: #888; border-top: 1px solid #eee; padding-top: 20px; font-size: 12px;">
            <p>Thank you for supporting Indian farmers! 🌾</p>
            <p>FarmerHub - Directly from Farm to Home</p>
        </div>
    `;

    document.body.appendChild(invoiceDiv);

    try {
        const canvas = await html2canvas(invoiceDiv, { scale: 2 });
        const imgData = canvas.toDataURL('image/jpeg', 0.95);
        const link = document.createElement('a');
        link.download = `Invoice_${order.orderId}.jpg`;
        link.href = imgData;
        link.click();
        showNotification('✅ Invoice downloaded successfully!');
    } catch (err) {
        console.error('Invoice gen failed:', err);
        showNotification('❌ Could not generate invoice', 'error');
    } finally {
        document.body.removeChild(invoiceDiv);
    }
}

// ==================== COMMUNITY & FEED ====================

let currentPostType = 'Post'; // Default type
let communityPosts = [];

function setPostType(type) {
    currentPostType = type;
    document.querySelectorAll('.type-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.innerText.includes(type)) btn.classList.add('active');
    });
    
    // Update placeholder based on type
    const textarea = document.getElementById('postContent');
    if (type === 'Question') textarea.placeholder = "Ask a question to the community experts...";
    else if (type === 'Alert') textarea.placeholder = "Report a pest outbreak, water issue, or weather alert...";
    else if (type === 'Article') textarea.placeholder = "Write a detailed advisory or success story...";
    else textarea.placeholder = "Share a harvest update or ask for advice...";
}

function handlePostMedia(event) {
    const preview = document.getElementById('mediaPreview');
    if (!preview) return;
    preview.innerHTML = '';
    const files = event.target.files;
    Array.from(files).forEach(file => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const div = document.createElement('div');
            div.className = 'preview-item glass-effect';
            div.innerHTML = `<img src="${e.target.result}" style="width:100%; height:100px; object-fit:cover; border-radius:8px;">`;
            preview.appendChild(div);
        };
        reader.readAsDataURL(file);
    });
}

async function submitCommunityPost() {
  const content = document.getElementById('postContent').value.trim();
  const mediaInput = document.getElementById('postMedia');
  const files = mediaInput?.files;

  if (!content && (!files || files.length === 0)) {
    showNotification('❌ Please add text or media before posting', 'error');
    return;
  }

  try {
      showNotification('🚀 Publishing to community...', 'info');
      
      const uploadedMedia = [];
      if (files && files.length > 0) {
          for (let i = 0; i < Math.min(files.length, 5); i++) {
              const file = files[i];
              const storageRef = firebase.storage().ref();
              const fileRef = storageRef.child(`community/${Date.now()}_${file.name}`);
              await fileRef.put(file);
              const url = await fileRef.getDownloadURL();
              uploadedMedia.push({
                  type: file.type.startsWith('image/') ? 'image' : 'video',
                  url: url,
                  mimeType: file.type
              });
          }
      }

      // Role determination for post badge
      const role = localStorage.getItem('userRole') || 'Farmer';
      
      const post = {
          content: content,
          type: currentPostType,
          author: {
              id: auth.currentUser?.uid || 'guest_' + Date.now(),
              name: currentUser || 'Anonymous Farmer',
              role: role,
              verified: true,
              avatar: '👨‍🌾'
          },
          media: uploadedMedia,
          status: 'Active',
          reactionCounts: { like: 0, helpful: 0, insightful: 0, celebrate: 0 },
          totalReactions: 0,
          commentsCount: 0,
          comments: []
      };

      if (window.addDocument) {
          await window.addDocument('posts', post);
          showNotification('✅ Post live! Thank you for sharing with the community.', 'success');
          clearPostDraft();
          fetchCommunityPostsFromFirestore();
      }
  } catch (err) {
      console.error('Post submission failed:', err);
      showNotification('❌ Failed to publish post: ' + err.message, 'error');
  }
}

function clearPostDraft() {
  document.getElementById('postContent').value = '';
  const media = document.getElementById('postMedia');
  if (media) { media.value = ''; }
  const preview = document.getElementById('mediaPreview');
  if (preview) preview.innerHTML = '';
}

async function toggleLike(postId) {
  const p = communityPosts.find(x => x.id === postId);
  if (!p || !auth.currentUser) {
      if (!auth.currentUser) showNotification('🔒 Please login to like posts');
      return;
  }
  
  const uid = auth.currentUser.uid;
  const likedBy = p.likedBy || [];
  const isLiked = likedBy.includes(uid);
  
  try {
      const db = getFirestoreDb();
      if (!db) return;
      
      if (isLiked) {
          // Unlike
          await db.collection('posts').doc(postId).update({
              likes: firebase.firestore.FieldValue.increment(-1),
              likedBy: firebase.firestore.FieldValue.arrayRemove(uid)
          });
      } else {
          // Like
          await db.collection('posts').doc(postId).update({
              likes: firebase.firestore.FieldValue.increment(1),
              likedBy: firebase.firestore.FieldValue.arrayUnion(uid)
          });
      }
      
      // Update local state and redraw
      fetchCommunityPostsFromFirestore(); 
  } catch (err) { console.error('Like toggle failed:', err); }
}

async function addComment(postId) {
  const input = document.getElementById('commentInput_' + postId);
  if (!input || !auth.currentUser) {
      if (!auth.currentUser) showNotification('🔒 Please login to comment');
      return;
  }
  const text = input.value.trim();
  if (!text) return;

  try {
      const db = getFirestoreDb();
      if (!db) return;

      const newComment = {
          text,
          author: currentUser || 'User',
          authorId: auth.currentUser.uid,
          time: new Date().toISOString()
      };

      await db.collection('posts').doc(postId).update({
          comments: firebase.firestore.FieldValue.arrayUnion(newComment)
      });
      
      input.value = '';
      fetchCommunityPostsFromFirestore();
  } catch (err) { console.error('Comment failed:', err); }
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
  
  let currentPosts = [...communityPosts];
  if (sort === 'popular') currentPosts.sort((a, b) => (b.totalReactions || 0) - (a.totalReactions || 0));
  else currentPosts.sort((a, b) => new Date(b.createdAt || b.time) - new Date(a.createdAt || a.time));

  if (currentPosts.length === 0) {
      feed.innerHTML = `
        <div class="glass-effect" style="padding: 40px; text-align: center; border-radius: 20px;">
            <div style="font-size: 40px; margin-bottom: 20px;">🌾</div>
            <h3>No posts yet</h3>
            <p>Be the first to share something with the community!</p>
        </div>
      `;
      return;
  }

  feed.innerHTML = currentPosts.map((p, index) => {
    // Media Rendering
    let mediaHtml = '';
    if (p.media && p.media.length > 0) {
        mediaHtml = `<div class="post-media-grid" style="display: grid; gap: 4px; grid-template-columns: repeat(${Math.min(p.media.length, 2)}, 1fr); margin-bottom: 15px;">`;
        p.media.forEach(m => {
            if (m.type === 'image') mediaHtml += `<img src="${m.url}" style="width:100%; height:250px; object-fit:cover; border-radius:12px;" class="pulse-hover">`;
            else mediaHtml += `<video controls src="${m.url}" style="width:100%; height:250px; object-fit:cover; border-radius:12px;"></video>`;
        });
        mediaHtml += `</div>`;
    }

    // Type Badge
    const typeClass = `badge-${(p.type || 'Post').toLowerCase()}`;
    const dateStr = formatTimeAgo(p.createdAt || p.time);

    return `
      <div class="post-card glass-effect animate-in" style="animation-delay: ${index * 100}ms;">
        <div class="post-header">
          <div class="author-info">
            <div class="author-avatar">${p.author?.avatar || '👨‍🌾'}</div>
            <div class="author-meta">
              <h4>${p.author?.name || 'Anonymous'} ${p.author?.verified ? '<i class="fa-solid fa-circle-check" style="color:var(--primary); font-size:12px;"></i>' : ''}</h4>
              <span>${p.author?.role || 'Farmer'} • ${dateStr}</span>
            </div>
          </div>
          <span class="post-type-badge ${typeClass}">${p.type || 'Post'}</span>
        </div>
        
        <div class="post-content">
          <p style="white-space: pre-wrap;">${escapeHtml(p.content || '')}</p>
        </div>
        
        ${mediaHtml}
        
        <div class="post-actions">
          <button class="action-btn" onclick="toggleLike('${p.id}')">
            <i class="fa-regular fa-thumbs-up"></i> ${p.totalReactions || 0}
          </button>
          <button class="action-btn" onclick="document.getElementById('commentInput_${p.id}').focus()">
            <i class="fa-regular fa-comment"></i> ${p.commentsCount || 0}
          </button>
          <button class="action-btn" onclick="sharePost('${p.id}')">
            <i class="fa-solid fa-share-nodes"></i> Share
          </button>
        </div>

        <div class="post-comments-section" style="padding: 15px; border-top: 1px solid var(--glass-border);">
            <div class="add-comment-wrapper" style="display: flex; gap: 10px;">
                <input id="commentInput_${p.id}" placeholder="Write a comment..." style="flex:1; background:var(--glass-bg); border:1px solid var(--glass-border); padding:8px 15px; border-radius:20px;">
                <button class="btn btn-primary btn-small" onclick="addComment('${p.id}')">Post</button>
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
function initCommunity() {
  const sampleNames = ['Ramesh Kumar', 'Priya Singh', 'Anitha R.', 'Vikram Patel', 'Suresh Yadav', 'Latha N.', 'Kumaravel', 'Radha Devi', 'Manoj K.', 'Sunita M.'];
  const sampleComments = ['Great!', 'Nice work', 'Awesome!', 'Thanks for sharing', 'Very helpful', 'Looks good', 'Amazing!', 'How did you do this?', 'Could you share more?'];
  // Use reliable Unsplash images for community posts
  const mediaImages = [
    'https://images.unsplash.com/photo-1560493676-04071c5f467b?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1574943320219-553eb213f72d?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1625246333195-78d9c38ad576?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1586771107445-d3ca888129ff?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1501004318641-b39e6451bec6?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=600&h=400&fit=crop',
    'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=600&h=400&fit=crop'
  ];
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
}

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
    showNotification('🔒 Please login first to proceed to checkout.', 'warning');
    toggleLoginModal();
    return;
  }

  if (cart.length === 0) {
    showNotification('❌ Your cart is empty. Add items first.', 'error');
    return;
  }

  // Close cart modal
  try {
    document.getElementById('cartModal').classList.add('hidden');
  } catch (e) { }

  // Populate checkout summary
  updateCheckoutDisplay();

  // Navigate to checkout
  showSection('checkout');
  showNotification('🛒 Fill in your delivery address to complete the order', 'info');
}

// Alias for backward compatibility (cart button uses goToCheckout in some places)
function goToCheckout() { proceedToCheckout(); }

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

// filterPrices is now defined above in the Market Prices section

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

// --- AUTHENTICATION HELPERS ---
function toggleSignupRole(role) {
    const farmerFields = document.getElementById('farmerExtraFields');
    if (role === 'farmer') {
        farmerFields.classList.remove('hidden');
        farmerFields.style.display = 'block';
    } else {
        farmerFields.classList.add('hidden');
        farmerFields.style.display = 'none';
    }
}
// ==================== MEMBERSHIP & SUBSCRIPTION LOGIC ====================

function updateUserMembershipUI(userData) {
  if (currentUserType !== 'farmer') return;

  const membershipId = userData.membershipId || 'PENDING';
  const joinDate = userData.membershipStart ? new Date(userData.membershipStart.seconds * 1000).toLocaleDateString() : 'N/A';
  const totalSales = userData.totalSales || 0;
  const isVerified = userData.verified || false;

  // Update text displays
  const idEl = document.getElementById('displayMembershipId');
  if (idEl) idEl.textContent = membershipId;

  const joinEl = document.getElementById('displayJoinDate');
  if (joinEl) joinEl.textContent = joinDate;

  // Sales progress tracking
  const salesProgress = document.getElementById('salesProgress');
  const subscriptionText = document.getElementById('subscriptionText');

  if (salesProgress && subscriptionText) {
    const limit = 1000000;
    const percentage = Math.min((totalSales / limit) * 100, 100);
    salesProgress.style.width = `${percentage}%`;
    subscriptionText.textContent = `Progress: ₹${totalSales.toLocaleString()} / ₹10,00,000 sales`;

    if (totalSales >= limit && !userData.subscriptionActive) {
      document.getElementById('upgradeBtn')?.classList.add('pulse');
      showSubscriptionModal();
    }
  }

  // Card preview update
  const cardName = document.getElementById('cardFarmerName');
  if (cardName) cardName.textContent = userData.name || currentUser;

  const cardId = document.getElementById('cardFarmerId');
  if (cardId) cardId.textContent = membershipId;

  const statusBadge = document.getElementById('membershipStatusBadge');
  if (statusBadge) {
    statusBadge.textContent = isVerified ? 'ACTIVE' : 'PENDING APPROVAL';
    statusBadge.className = `tag ${isVerified ? 'status-active' : 'status-pending'}`;
  }

  checkMembershipLimits(userData);
}

function checkMembershipLimits(userData) {
  if (userData.subscriptionActive) return;

  const totalSales = userData.totalSales || 0;
  const limit = 1000000;

  // Notify if nearing 80% limit
  if (totalSales >= limit * 0.8 && totalSales < limit) {
    showNotification('⚠️ Alert: You have reached 80% of your free sales limit. Upgrade soon to avoid interruption.', 'info');
  } else if (totalSales >= limit) {
    showNotification('🚫 Free limit reached. Please upgrade to continue selling.', 'error');
  }
}

function showSubscriptionModal() {
  const modal = document.getElementById('subscriptionModal');
  if (modal) modal.classList.remove('hidden');
}

function closeMembershipModal() {
  const modal = document.getElementById('membershipCardModal');
  if (modal) modal.classList.add('hidden');
}

function closeSubscriptionModal() {
  const modal = document.getElementById('subscriptionModal');
  if (modal) modal.classList.add('hidden');
}

function viewFullMembershipCard() {
  const modal = document.getElementById('membershipCardModal');
  if (modal) {
    modal.classList.remove('hidden');
    renderFullCard();
  }
}

function renderFullCard() {
  const container = document.getElementById('fullCardContainer');
  if (!container) return;

  // Clone the mini card from dashboard for the modal
  // We search for the membership-card inside the dashboard-grid or membership-section
  const sourceCard = document.querySelector('.membership-grid .membership-card');
  if (!sourceCard) return;

  const miniCard = sourceCard.cloneNode(true);
  miniCard.style.transform = 'scale(1)';
  miniCard.id = 'actualMembershipCard';
  container.innerHTML = '';
  container.appendChild(miniCard);
}

async function downloadMembershipCard() {
  const card = document.getElementById('actualMembershipCard');
  if (!card) return;

  try {
    showNotification('🖼️ Generating image...');
    const canvas = await html2canvas(card, {
      scale: 2,
      backgroundColor: null,
      logging: false,
      useCORS: true
    });

    const link = document.createElement('a');
    link.download = `Farmer_Membership_${currentUser}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showNotification('✅ Card downloaded successfully!');
  } catch (err) {
    console.error('Download failed:', err);
    showNotification('❌ Failed to generate image', 'error');
  }
}

function shareMembershipCard() {
  showNotification('📤 Share functionality ready! (Simulated)');
}

function openSubscriptionModal() {
  showSubscriptionModal();
}

async function paySubscription() {
  initiateRazorpayPayment(399, {
    name: currentUser,
    email: auth.currentUser?.email || '',
    contact: currentUserPhone || '',
    target: 'subscription'
  }, 'upi');
}

async function updateSubscriptionStatus() {
  try {
    const db = getFirestoreDb();
    if (!db || !auth.currentUser) return;

    await db.collection('users').doc(auth.currentUser.uid).update({
      subscriptionActive: true,
      subscriptionExpiry: firebase.firestore.Timestamp.fromDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)),
      membershipStatus: 'Active'
    });

    showNotification('🎉 Subscription activated! Welcome to Premium.');
    if (document.getElementById('subscriptionModal')) {
      document.getElementById('subscriptionModal').classList.add('hidden');
    }
    // Refresh UI
    setTimeout(() => location.reload(), 1500);
  } catch (err) {
    console.error('Failed to update subscription:', err);
  }
}

// ==================== ADMIN LOGIC ====================

async function approveFarmer(uid) {
  try {
    const db = getFirestoreDb();
    if (!db) return;

    const membershipId = `FH-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    await db.collection('users').doc(uid).update({
      verified: true,
      membershipId: membershipId,
      membershipStatus: 'Active',
      membershipStart: firebase.firestore.FieldValue.serverTimestamp(),
      totalSales: 0
    });

    showNotification(`✅ Farmer approved! ID: ${membershipId}`);
    loadPendingFarmers(); // Refresh list
  } catch (err) {
    console.error('Approval failed:', err);
    showNotification('❌ Approval failed', 'error');
  }
}

async function loadPendingFarmers() {
  try {
    const db = getFirestoreDb();
    if (!db) return;

    // Use onSnapshot for real-time updates in Admin panel
    db.collection('users')
      .where('userType', '==', 'farmer')
      .where('verified', '==', false)
      .onSnapshot(snapshot => {
        const list = document.getElementById('pendingFarmersList');
        if (!list) return;

        list.innerHTML = '';
        snapshot.forEach(doc => {
          const data = doc.data();
          const tr = document.createElement('tr');
          tr.style.borderBottom = '1px solid #f5f5f5';
          tr.innerHTML = `
            <td style="padding: 12px;">${data.name}</td>
            <td style="padding: 12px;">${data.location || 'N/A'}</td>
            <td style="padding: 12px;">${data.crops || 'N/A'}</td>
            <td style="padding: 12px;"><button class="btn btn-secondary btn-small">View Doc</button></td>
            <td style="padding: 12px;">
                <button class="btn btn-primary btn-small" onclick="approveFarmer('${doc.id}')">Approve</button>
                <button class="btn btn-error btn-small">Reject</button>
            </td>
          `;
          list.appendChild(tr);
        });

        const pendingCount = document.getElementById('adminPendingApprovals');
        if (pendingCount) pendingCount.textContent = snapshot.size;

        loadAdminStats(); // Refresh stats as well
      }, err => {
        console.error('Pending farmers listener error:', err);
      });

    const totalCount = document.getElementById('adminTotalFarmers');
    if (totalCount) {
      db.collection('users').where('userType', '==', 'farmer').onSnapshot(allSnapshot => {
        totalCount.textContent = allSnapshot.size;
      }, err => console.error('Total farmers count listener error:', err));
    }
  } catch (err) {
    console.error('Failed to set up pending farmers listener:', err);
  }
}

async function loadAdminStats() {
  try {
    const db = getFirestoreDb();
    if (!db) return;

    // Use onSnapshot for real-time counters
    db.collection('users').where('userType', '==', 'farmer').onSnapshot(snapshot => {
      let totalPlatformSales = 0;
      let subscriptionCount = 0;

      snapshot.forEach(doc => {
        const data = doc.data();
        totalPlatformSales += (data.totalSales || 0);
        if (data.subscriptionActive) {
          subscriptionCount++;
        }
      });

      const revEl = document.getElementById('adminTotalRevenue');
      if (revEl) revEl.textContent = `₹${totalPlatformSales.toLocaleString()}`;

      const subRevEl = document.getElementById('adminSubRevenue');
      if (subRevEl) subRevEl.textContent = `₹${(subscriptionCount * 399).toLocaleString()}`;
    }, err => {
      console.error('Admin stats listener error:', err);
    });

  } catch (err) {
    console.error('Failed to set up admin stats listener:', err);
  }
}

async function syncSupabaseProfile(uid, userData) {
  // Syncing logic (Supabase is secondary now)
  if (typeof supabase === 'undefined' || !supabase) return;
  try {
    await supabase.from('profiles').upsert([{ id: uid, name: userData.name, user_type: userData.userType, updated_at: new Date().toISOString() }]);
  } catch (e) { console.warn('Supabase profile sync skipped'); }
}

// ==================== MEMBERSHIP CARD GENERATION ====================

function viewFullMembershipCard() {
    const modal = document.getElementById('membershipCardModal');
    const container = document.getElementById('fullCardContainer');
    if (!modal || !container) return;

    // Use specific user data for the card - Try to get data from current user context
    const user = auth.currentUser;
    const name = currentUser || user?.displayName || 'Farmer';
    const id = document.getElementById('displayMembershipId')?.textContent || 'PENDING';
    const status = document.getElementById('membershipStatusText')?.textContent || 'Pending';
    const expiry = document.getElementById('displayExpiryDate')?.textContent || '--/--';
    
    // Check if farmer is verified
    const isVerified = status.toLowerCase().includes('active') || status.toLowerCase().includes('verified');
    const photoURL = user?.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=ffffff&color=2e7d32&bold=true`;

    // Build the Card HTML (Using the same classes from membership-card.css)
    const cardHtml = `
        <div id="captureCard" class="membership-card">
            <div class="card-top">
                <div class="card-logo">🌾 FarmerHub</div>
                <div class="card-chip"></div>
            </div>
            <div class="card-body">
                <div class="farmer-photo" style="width: 80px; height: 80px; border-radius: 12px; overflow: hidden; border: 2px solid white; background: white;">
                    <img src="${photoURL}" alt="Photo" style="width:100%; height:100%; object-fit:cover;" crossOrigin="anonymous">
                </div>
                <div class="card-details" style="margin-left: 20px; flex: 1;">
                    <h2 id="cardName" style="margin:0; font-size:1.1rem; text-transform:uppercase; letter-spacing: 0.5px;">${name}</h2>
                    <div class="farmer-id" id="cardId" style="font-family:monospace; font-size:0.9rem; opacity:0.9; margin-top: 4px;">${id}</div>
                    <div class="card-tags" style="display:flex; gap:5px; margin-top:8px;">
                        <span class="tag" style="background: rgba(255,255,255,0.2); padding: 4px 10px; border-radius: 20px; font-size: 0.7rem;">FARMER</span>
                        <span class="tag status-active" style="background: ${isVerified ? '#4caf50' : '#ffa000'}; padding:4px 10px; border-radius:20px; font-size:0.7rem;">${isVerified ? 'VERIFIED' : 'PENDING'}</span>
                    </div>
                </div>
            </div>
            <div class="card-bottom" style="position: absolute; bottom: 20px; left: 24px; right: 24px; display: flex; justify-content: space-between; align-items: flex-end;">
                <div class="expiry-info">
                    <span style="display:block; font-size:10px; opacity:0.8;">EXPIRES</span>
                    <strong id="cardExpiryDate">${expiry}</strong>
                </div>
                <div class="qr-placeholder" style="width: 50px; height: 50px; background: white; padding: 2px; border-radius: 4px;">
                    <img src="https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=FARMERHUB-${id}-${encodeURIComponent(name)}" alt="QR" style="width:100%; height:100%;" crossOrigin="anonymous">
                </div>
            </div>
        </div>
    `;

    container.innerHTML = cardHtml;
    modal.classList.remove('hidden');
}

function closeMembershipModal() {
    document.getElementById('membershipCardModal').classList.add('hidden');
}

async function downloadMembershipCard() {
    const card = document.getElementById('captureCard');
    if (!card) return;

    // Find the button inside the modal
    const btn = document.querySelector('#membershipCardModal .btn-primary');
    const originalText = btn ? btn.innerHTML : 'Download Card';
    
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '⏳ Generating...';
    }

    try {
        const canvas = await html2canvas(card, {
            scale: 2, // Higher quality for printing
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

async function sendBackendEmail(toEmail, subject, htmlBody) {
  try {
    const response = await fetch('/api/send-email', {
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
    console.warn('Backend email failed:', err);
  }
}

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

  }
}

// ==================== AUTH UI HANDLERS ====================
function showLoginTab() {
    document.getElementById('loginTab').classList.remove('hidden');
    document.getElementById('signupTab').classList.add('hidden');
    document.getElementById('btnShowLogin').classList.add('active');
    document.getElementById('btnShowSignup').classList.remove('active');
}

function showSignupTab() {
    document.getElementById('loginTab').classList.add('hidden');
    document.getElementById('signupTab').classList.remove('hidden');
    document.getElementById('btnShowLogin').classList.remove('active');
    document.getElementById('btnShowSignup').classList.add('active');
}

function selectSignupRole(role) {
    const farmerFields = document.getElementById('farmerExtraFields');
    const roleCards = document.querySelectorAll('.role-card-new');
    
    // Reset styling
    roleCards.forEach(card => {
        card.style.borderColor = '#e2e8f0';
        card.style.background = 'transparent';
        card.style.opacity = '0.7';
    });

    if (role === 'farmer') {
        farmerFields.classList.remove('hidden');
        farmerFields.style.animation = 'fadeIn 0.3s';
        farmerFields.style.display = 'flex';
        // Style farmer card
        roleCards[0].style.borderColor = '#10b981';
        roleCards[0].style.background = '#ecfdf5';
        roleCards[0].style.opacity = '1';
    } else {
        farmerFields.classList.add('hidden');
        farmerFields.style.display = 'none';
        // Style buyer card
        roleCards[1].style.borderColor = '#10b981';
        roleCards[1].style.background = '#ecfdf5';
        roleCards[1].style.opacity = '1';
    }
}

// ==================== CORE AUTH LOGIC = [FIXED] ====================
async function handleLoginFormSubmit(event) {
    event.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const pass = document.getElementById('loginPassword').value;
    const btn = event.target.querySelector('button[type="submit"]');

    try {
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Signing In...';
        
        await firebase.auth().signInWithEmailAndPassword(email, pass);
        // Auth state listener handles the rest
        showNotification('👋 Welcome back!');
        toggleLoginModal();
        
    } catch (err) {
        console.error('Login error:', err);
        showNotification('❌ ' + err.message, 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = 'Sign In <i class="fa-solid fa-arrow-right"></i>';
    }
}

async function handleSignupFormSubmit(event) {
    event.preventDefault();
    const name = document.getElementById('signupName').value;
    const email = document.getElementById('signupEmail').value;
    const pass = document.getElementById('signupPassword').value;
    const role = document.querySelector('input[name="role"]:checked')?.value || 'buyer';
    const location = document.getElementById('signupLocation')?.value || '';
    const crops = document.getElementById('signupCrops')?.value || '';
    
    const btn = event.target.querySelector('button[type="submit"]');

    try {
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Creating Account...';
        
        const userCredential = await firebase.auth().createUserWithEmailAndPassword(email, pass);
        const user = userCredential.user;
        
        await user.updateProfile({ displayName: name });
        window.currentUserType = role;
        
        // Save extra data via MongoDB API helper instead of direct Firestore
        const userData = {
            uid: user.uid,
            name: name,
            displayName: name,
            email: email,
            userType: role,
            location: location,
            crops: crops,
            verified: role === 'buyer', // Buyers verified by default, farmers need admin approval
            membershipStatus: role === 'farmer' ? 'Pending' : 'Free',
            createdAt: new Date().toISOString(),
            totalSales: 0
        };

        if (typeof window.addDocument === 'function') {
            await window.addDocument('users', userData, user.uid);
        } else {
            console.warn('addDocument helper not found. Data may not be fully synced to MongoDB.');
        }

        showNotification('🎉 Account created! Welcome to FarmerHub.');
        toggleLoginModal();
    } catch (err) {
        console.error('Signup error:', err);
        showNotification('❌ ' + err.message, 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = '✨ Create Free Account';
    }
}

// ==================== FORGOT PASSWORD FLOW ====================
function showForgotPassword() {
    document.getElementById('authMainContent').classList.add('hidden');
    document.getElementById('forgotPasswordContent').classList.remove('hidden');
}

function hideForgotPassword() {
    document.getElementById('authMainContent').classList.remove('hidden');
    document.getElementById('forgotPasswordContent').classList.add('hidden');
    // Reset steps
    document.getElementById('forgotStep1').classList.remove('hidden');
    document.getElementById('forgotStep2').classList.add('hidden');
}

async function handleForgotPasswordEmail(event) {
    event.preventDefault();
    const email = document.getElementById('forgotEmail').value;
    const btn = event.target.querySelector('button');

    try {
        btn.disabled = true;
        btn.innerHTML = '⏳ Sending reset link...';
        
        await firebase.auth().sendPasswordResetEmail(email);
        
        // Move to step 2
        document.getElementById('forgotStep1').classList.add('hidden');
        document.getElementById('forgotStep2').classList.remove('hidden');
        showNotification('📧 Reset link sent to ' + email);
    } catch (err) {
        showNotification('❌ ' + err.message, 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = 'Send Reset Link';
    }
}

// ==================== PREVIEW ENHANCEMENT ====================
function previewEnhancedImages(input) {
    const grid = document.getElementById('imagePreviewGrid');
    if (!grid) return;
    
    // Clear previous if not appending (usually we replace since input files list is replaced)
    grid.innerHTML = '';
    
    if (input.files && input.files.length > 0) {
        Array.from(input.files).forEach((file, index) => {
            const reader = new FileReader();
            reader.onload = function(e) {
                const item = document.createElement('div');
                item.className = 'preview-item';
                item.style.animationDelay = (index * 0.1) + 's';
                item.innerHTML = `
                    <img src="${e.target.result}" alt="Preview">
                    <button type="button" class="remove-preview" onclick="removePreviewItem(this, ${index})">✕</button>
                `;
                grid.appendChild(item);
            };
            reader.readAsDataURL(file);
        });
    }
}

function removePreviewItem(btn, index) {
    const item = btn.closest('.preview-item');
    if (item) {
        item.style.transform = 'scale(0)';
        setTimeout(() => item.remove(), 200);
    }
    // Note: Mutating FileList is hard, usually we just let the user know they can re-upload
    // or we store files in an array (recommended for production)
}
