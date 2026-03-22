/**
 * ========================================
 * FIREBASE QUICK REFERENCE CHEAT SHEET
 * FarmerHub Agricultural Marketplace
 * ========================================
 * 
 * This file contains quick code snippets for common Firebase operations
 * Copy & paste these into your event handlers as needed
 */

// ==================== AUTHENTICATION ====================

// 1. Check if user is logged in
if (getCurrentUser()) {
  console.log('User is logged in');
} else {
  console.log('User is not logged in');
}

// 2. Get current user info
const user = getCurrentUser();
console.log('Email:', user.email);
console.log('UID:', user.uid);
console.log('Name:', user.displayName);

// 3. Login user
try {
  await loginUser('farmer@example.com', 'password123');
  console.log('Login successful');
} catch (error) {
  console.error('Login failed:', error.message);
  // Handle specific errors:
  // auth/user-not-found, auth/wrong-password, auth/invalid-email
}

// 4. Sign up new user
try {
  await registerUser('farmer@example.com', 'password123', 'John Farmer');
  console.log('Registration successful');
  
  // Automatically create user profile
  const user = getCurrentUser();
  await addDocument('users', {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    userType: 'farmer'
  }, user.uid);
  
} catch (error) {
  console.error('Registration failed:', error.message);
  // Handle specific errors:
  // auth/email-already-in-use, auth/weak-password
}

// 5. Logout user
await logoutUser();
console.log('User logged out');

// 6. Send password reset email
try {
  await resetPassword('farmer@example.com');
  console.log('Reset email sent');
} catch (error) {
  console.error('Reset failed:', error.message);
  // Error: auth/user-not-found
}

// ==================== FIRESTORE - FARMERS ====================

// 1. Create farmer profile
const farmerId = getCurrentUser().uid;
await addDocument('farmers', {
  uid: farmerId,
  email: getCurrentUser().email,
  name: 'Rajesh Kumar',
  phone: '9876543210',
  village: 'Poondi',
  district: 'Thiruvallur',
  state: 'Tamil Nadu',
  pincode: '601301',
  totalLand: 5, // acres
  landOwnership: 'Owner',
  farmingType: 'Organic',
  governmentId: 'AADHAR123456789',
  bankAccount: '1234567890',
  ifscCode: 'SBIN0001234'
}, farmerId);

// 2. Get farmer profile
const farmer = await getDocument('farmers', farmerId);
console.log('Farmer Name:', farmer.name);
console.log('Farm Location:', farmer.village, farmer.district);

// 3. Update farmer profile
await updateDocument('farmers', farmerId, {
  phone: '9876543211',
  totalLand: 6
});

// 4. Get all farmers (read for browsing)
const allFarmers = await getAllDocuments('farmers');
allFarmers.forEach(farmer => {
  console.log(`${farmer.name} - ${farmer.village}`);
});

// ==================== FIRESTORE - CROPS ====================

// 1. Add new crop listing
const cropId = await addDocument('crops', {
  farmerId: farmerId,
  cropName: 'Rice',
  variety: 'Basmati',
  quantity: 500, // kg
  price: 45, // per kg
  farmingMethod: 'Organic',
  soilType: 'Loamy',
  harvestDate: new Date('2026-06-15'),
  photos: [
    'https://example.com/crop1.jpg',
    'https://example.com/crop2.jpg'
  ],
  description: 'Premium quality basmati rice grown organically'
});
console.log('Crop added with ID:', cropId);

// 2. Get my crops
const myCrops = await queryDocuments('crops', 'farmerId', '==', farmerId);
console.log('I have', myCrops.length, 'crop listings');

// 3. Find crops by farming method
const organicCrops = await queryDocuments('crops', 'farmingMethod', '==', 'Organic');
console.log('Found', organicCrops.length, 'organic crops');

// 4. Find crops by district/location
// (You'd need to query by farmer's district)
const farmerCrops = await queryDocuments('crops', 'farmerId', '==', someFarmerId);

// 5. Update crop price
await updateDocument('crops', cropId, {
  price: 50, // new price
  updatedAt: firebase.firestore.FieldValue.serverTimestamp()
});

// 6. Soft delete a crop (mark as inactive instead of deleting)
await updateDocument('crops', cropId, {
  active: false
});

// ==================== FIRESTORE - QUERIES ====================

// 1. Query with single condition
const results = await queryDocuments('crops', 'farmingMethod', '==', 'Organic');

// 2. Query by range (need to modify queryDocuments for complex queries)
// For now, get all and filter
const allCrops = await getAllDocuments('crops');
const expensive = allCrops.filter(crop => crop.price > 100);

// 3. Search by farmer ID
const sellerCrops = await queryDocuments('crops', 'farmerId', '==', 'farmerId123');

// ==================== FIRESTORE - COMMUNITY POSTS ====================

// 1. Create community post
await addDocument('community', {
  userId: getCurrentUser().uid,
  userName: 'Rajesh Kumar',
  content: 'Just harvested my organic tomatoes! #farming',
  image: 'https://example.com/tomato.jpg',
  likes: 0,
  comments: [],
  timestamp: firebase.firestore.FieldValue.serverTimestamp()
});

// 2. Get all community posts
const posts = await getAllDocuments('community');
posts.forEach(post => {
  console.log(`${post.userName}: ${post.content}`);
});

// ==================== FIRESTORE - ORDERS ====================

// 1. Create purchase order
const orderId = await addDocument('orders', {
  buyerId: getCurrentUser().uid,
  sellerId: selectedFarmer.uid,
  cropId: selectedCrop.id,
  quantity: 50, // kg
  totalPrice: 50 * selectedCrop.price,
  status: 'pending', // pending, confirmed, shipped, delivered, cancelled
  paymentMethod: 'COD',
  deliveryAddress: '123 Main Street, City, State',
  orderDate: firebase.firestore.FieldValue.serverTimestamp(),
  expectedDelivery: new Date('2026-03-15')
});

// 2. Get my purchases
const myOrders = await queryDocuments('orders', 'buyerId', '==', getCurrentUser().uid);

// 3. Get my sales
const mySales = await queryDocuments('orders', 'sellerId', '==', getCurrentUser().uid);

// 4. Update order status
await updateDocument('orders', orderId, {
  status: 'confirmed'
});

// ==================== ERROR HANDLING ====================

// Wrap database operations in try-catch
async function safeOperation() {
  try {
    const data = await getDocument('farmers', farmerId);
    console.log('Success:', data);
  } catch (error) {
    if (error.code === 'permission-denied') {
      console.error('You do not have permission to access this');
    } else if (error.code === 'not-found') {
      console.error('Document not found');
    } else if (error.code === 'unavailable') {
      console.error('Firestore is currently unavailable');
    } else {
      console.error('Unknown error:', error.message);
    }
  }
}

// ==================== BATCH OPERATIONS ====================

// Create multiple documents at once
async function createBatch() {
  const batch = [];
  
  batch.push(
    addDocument('crops', { cropName: 'Rice', price: 45 }),
    addDocument('crops', { cropName: 'Wheat', price: 40 }),
    addDocument('crops', { cropName: 'Cotton', price: 80 })
  );
  
  const results = await Promise.all(batch);
  console.log('Created', results.length, 'crops');
}

// ==================== REAL-TIME LISTENERS ====================

// Listen for changes to a document (requires custom implementation)
// This would need to be added to firebase-config.js:
function listenToFarmer(farmerId, callback) {
  if (!db) return;
  return db.collection('farmers').doc(farmerId).onSnapshot(
    (doc) => callback(doc.data()),
    (error) => console.error('Error listening:', error)
  );
}

// Use it like:
// const unsubscribe = listenToFarmer(farmerId, (farmerData) => {
//   console.log('Farmer data updated:', farmerData);
// });
// unsubscribe(); // Stop listening when done

// ==================== DEBUGGING ====================

// Log performance info
performance.mark('firebaseStart');
const data = await getDocument('farmers', farmerId);
performance.mark('firebaseEnd');
performance.measure('firebase', 'firebaseStart', 'firebaseEnd');
console.log(performance.getEntriesByName('firebase')[0]);

// Check storage usage
console.log('Current user UID:', getCurrentUser()?.uid);
console.log('Current user email:', getCurrentUser()?.email);

// Test Firestore connection
const testResult = await testFirebaseConnection();
console.table(testResult);
