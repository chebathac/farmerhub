# Firebase Setup & Configuration Guide

## ✅ Your Connection Status

**Project ID:** `farmer-3a2d1`  
**Status:** ✅ Connected (firebase-config.js handles all initialization)

---

## 🔧 Testing Firebase Connection

### From Browser Console

1. Open your browser's Developer Tools (F12)
2. Go to the **Console** tab
3. Run this command to test the connection:

```javascript
testFirebaseConnection()
```

You should see output like:
```
✅ All Firebase services initialized
📍 Project: farmer-3a2d1
```

---

## 📚 Using Firebase in Your Code

### Authentication Functions

```javascript
// Register a new user
await registerUser(email, password, displayName)

// Login user
await loginUser(email, password)

// Logout user
await logoutUser()

// Reset password
await resetPassword(email)

// Get current user
getCurrentUser()
```

### Firestore Database Functions

```javascript
// Add a document
await addDocument('farmers', {
  name: 'John Doe',
  phone: '9876543210',
  village: 'Poondi'
})

// Get a document
const farmer = await getDocument('farmers', 'docId')

// Update a document
await updateDocument('farmers', 'docId', { phone: '1234567890' })

// Delete a document
await deleteDocument('farmers', 'docId')

// Query documents
const results = await queryDocuments('crops', 'farmerId', '==', 'userId123')

// Get all documents
const allFarmers = await getAllDocuments('farmers')
```

---

## 🔐 Firestore Security Rules

Your Firestore database needs security rules to prevent unauthorized access. Follow these steps:

### Step 1: Go to Firebase Console
1. Visit https://console.firebase.google.com
2. Select your project **farmer-3a2d1**
3. Go to **Firestore Database** → **Rules**

### Step 2: Copy & Paste These Rules

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // ==================== AUTHENTICATION HELPERS ====================
    function isSignedIn() {
      return request.auth != null;
    }
    
    function isOwner(userId) {
      return request.auth.uid == userId;
    }
    
    function isAdmin() {
      return request.auth.token.admin == true;
    }
    
    // ==================== FARMERS COLLECTION ====================
    match /farmers/{farmerId} {
      // Farmers can read their own document
      allow read: if isSignedIn() && (
        isOwner(farmerId) || 
        isAdmin()
      );
      
      // Farmers can create their own document
      allow create: if isSignedIn() && 
        request.resource.data.uid == request.auth.uid &&
        request.resource.data.email == request.auth.token.email;
      
      // Farmers can update their own document
      allow update: if isSignedIn() && 
        isOwner(farmerId);
      
      // Only admins can delete
      allow delete: if isAdmin();
    }
    
    // ==================== CROPS COLLECTION ====================
    match /crops/{cropId} {
      // Anyone can read crop listings
      allow read: if true;
      
      // Only farmers can create crops
      allow create: if isSignedIn() && 
        request.resource.data.farmerId == request.auth.uid;
      
      // Only crop owner can update
      allow update: if isSignedIn() && 
        isOwner(resource.data.farmerId);
      
      // Only crop owner can delete
      allow delete: if isSignedIn() && 
        isOwner(resource.data.farmerId);
    }
    
    // ==================== USERS COLLECTION ====================
    match /users/{userId} {
      // Users can read their own profile
      allow read: if isSignedIn() && isOwner(userId);
      
      // Users can create their own profile
      allow create: if isSignedIn() && 
        request.resource.data.uid == request.auth.uid;
      
      // Users can update their own profile
      allow update: if isSignedIn() && isOwner(userId);
      
      // Users cannot delete their profile
      allow delete: if false;
    }
    
    // ==================== COMMUNITY POSTS ====================
    match /community/{postId} {
      // Anyone can read posts
      allow read: if true;
      
      // Only logged-in users can create posts
      allow create: if isSignedIn() && 
        request.resource.data.userId == request.auth.uid;
      
      // Only post owner can update
      allow update: if isSignedIn() && 
        isOwner(resource.data.userId);
      
      // Only post owner or admin can delete
      allow delete: if isSignedIn() && (
        isOwner(resource.data.userId) || 
        isAdmin()
      );
    }
    
    // ==================== ORDERS COLLECTION ====================
    match /orders/{orderId} {
      // Users can read their own orders
      allow read: if isSignedIn() && (
        isOwner(resource.data.buyerId) || 
        isOwner(resource.data.sellerId) ||
        isAdmin()
      );
      
      // Users can create orders
      allow create: if isSignedIn() && 
        request.resource.data.buyerId == request.auth.uid;
      
      // Only order participants can update
      allow update: if isSignedIn() && (
        isOwner(resource.data.buyerId) || 
        isOwner(resource.data.sellerId)
      );
      
      // Only admin can delete
      allow delete: if isAdmin();
    }
    
  }
}
```

### Step 3: Click "Publish"

---

## 📊 Database Structure

Here's how you should organize your Firestore collections:

### `farmers` Collection
```
farmers/{farmerId}
├── uid: string (user's Firebase UID)
├── email: string
├── name: string
├── phone: string
├── village: string
├── district: string
├── state: string
├── totalLand: number (acres)
├── farmingType: string (Organic/Conventional)
├── governmentId: string
├── bankAccount: string
├── createdAt: timestamp
└── updatedAt: timestamp
```

### `crops` Collection
```
crops/{cropId}
├── farmerId: string (reference to farmers/{farmerId})
├── cropName: string
├── variety: string
├── quantity: number (kg)
├── price: number (₹ per kg)
├── farmingMethod: string
├── soilType: string
├── harvestDate: date
├── photos: array [urls]
├── createdAt: timestamp
└── updatedAt: timestamp
```

### `users` Collection (For all authenticated users)
```
users/{userId}
├── uid: string
├── email: string
├── displayName: string
├── phone: string
├── userType: string (farmer/buyer/admin)
├── profileImage: string (URL)
├── createdAt: timestamp
└── updatedAt: timestamp
```

---

## 🚀 How It Works in Your App

### Automatic User Creation on Login/Signup

When a user signs up, `firebase-config.js` automatically:

1. Creates a user in Firebase Authentication
2. Creates a document in `/users/{userId}` collection with their profile
3. Sets up authentication state monitoring
4. Logs them in

### Example: Creating a New Crop

```javascript
// This is already integrated in your app.js
const newCrop = await addDocument('crops', {
  farmerId: getCurrentUser().uid,
  cropName: 'Rice',
  variety: 'Basmati',
  quantity: 500,
  price: 45,
  farmingMethod: 'Organic',
  soilType: 'Loamy',
  harvestDate: new Date('2026-06-15')
});

console.log('Crop added:', newCrop);
```

---

## 🔍 Debugging

### Check Firestore is Working

In browser console:
```javascript
// Get all farmers
const farmers = await getAllDocuments('farmers')
console.log('Farmers:', farmers)a

// Query crops by farming method
const organic = await queryDocuments('crops', 'farmingMethod', '==', 'Organic')
console.log('Organic crops:', organic)
```

### Check Authentication

```javascript
const user = getCurrentUser()
console.log('Current user:', user)
console.log('UID:', user?.uid)
console.log('Email:', user?.email)
```

---

## ⚠️ Common Issues & Solutions

### Issue: "Firebase is not defined"
**Solution:** Make sure Firebase SDK scripts load BEFORE firebase-config.js

### Issue: "Permission denied" when writing to Firestore
**Solution:** Check your Firestore security rules - they might be blocking writes

### Issue: "User not found" when logging in
**Solution:** Make sure the user has signed up first - new accounts must be created

### Issue: Offline mode errors
**Solution:** This is normal - Firestore will sync when back online. Your data is cached locally.

---

## 📞 Support

For more information:
- [Firebase Console](https://console.firebase.google.com)
- [Firebase JavaScript SDK Docs](https://firebase.google.com/docs/web)
- [Firestore Documentation](https://firebase.google.com/docs/firestore)

---

**Last Updated:** March 5, 2026  
**Project:** FarmerHub Agricultural Marketplace
