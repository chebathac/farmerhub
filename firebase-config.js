/**
 * ==================== FIREBASE CONFIGURATION & INITIALIZATION ====================
 * This file initializes Firebase and provides helper functions for authentication
 * and database operations. 
 */

// ==================== CHECK IF FIREBASE IS AVAILABLE ====================
if (typeof firebase === 'undefined') {
  console.error('❌ Firebase SDK not loaded. Make sure Firebase scripts are included in HTML before this file.');
}

// ==================== FIREBASE CONFIG ====================
const firebaseConfig = {
  apiKey: "AIzaSyDyPXTqnUKWMfSItV-goITzBMGXb19w9mI",
  authDomain: "faaa-6430d.firebaseapp.com",
  projectId: "faaa-6430d",
  storageBucket: "faaa-6430d.firebasestorage.app",
  messagingSenderId: "106972965437",
  appId: "1:106972965437:web:236c243723c2319bacd854",
  measurementId: "G-5B9C49G7K1"
};

// ==================== INITIALIZE FIREBASE ====================
let firebaseApp = null;
let auth = null;
let db = null;

try {
  if (!firebase.apps || !firebase.apps.length) {
    firebaseApp = firebase.initializeApp(firebaseConfig);
    auth = firebase.auth();
    db = firebase.firestore();
    console.log('✅ Firebase initialized successfully');
    console.log('📍 Project ID:', firebaseConfig.projectId);
  } else {
    firebaseApp = firebase.app();
    auth = firebase.auth();
    db = firebase.firestore();
    console.log('✅ Firebase already initialized');
  }
} catch (error) {
  console.error('❌ Firebase initialization failed:', error);
  console.error('Details:', error.message);
}

// ==================== FIRESTORE CONFIGURATION ====================
if (db) {
  // Set local persistence (offline support)
  db.enablePersistence()
    .then(() => console.log('✅ Firestore offline persistence enabled'))
    .catch(err => {
      if (err.code === 'failed-precondition') {
        console.warn('⚠️ Multiple tabs open - persistence disabled');
      } else if (err.code === 'unimplemented') {
        console.warn('⚠️ Persistence not supported in this browser');
      }
    });
}

// ==================== AUTHENTICATION STATE LISTENER ====================
if (auth) {
  auth.onAuthStateChanged(async user => {
    if (user) {
      console.log('✅ User logged in:', user.email);
      window.currentUser = user;

      // Fetch user role from Firestore (or fallback)
      try {
        const userDoc = await getDocument('users', user.uid);
        if (userDoc && userDoc.userType) {
          window.currentUserType = userDoc.userType;
        } else if (userDoc && userDoc.role) {
          window.currentUserType = userDoc.role;
        } else {
          window.currentUserType = 'buyer';
        }

        // --- Synchronize with MongoDB ---
        const baseUrl = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') 
          ? 'http://localhost:3000' 
          : '';
          
        fetch(`${baseUrl}/api/users`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            uid: user.uid,
            email: user.email,
            displayName: userDoc?.displayName || user.displayName,
            userType: window.currentUserType,
            phone: userDoc?.phone || null,
            address: userDoc?.address || null
          })
        }).then(res => res.json())
          .then(data => console.log('✅ Synchronized MongoDB User profile:', data))
          .catch(err => console.warn('⚠️ MongoDB sync failed:', err));

      } catch (err) {
        console.warn('Could not fetch user role, defaulting to buyer');
        window.currentUserType = 'buyer';
      }

      // Update UI
      updateUserUIOnAuth(user);
      if (typeof applyRoleBasedUI === 'function') {
        applyRoleBasedUI(window.currentUserType);
      }
    } else {
      console.log('ℹ️ No user logged in');
      window.currentUser = null;
      window.currentUserType = null;
      updateUserUIOnLogout();
    }
  });
}

// ==================== HELPER: UPDATE UI ON LOGIN ====================
function updateUserUIOnAuth(user) {
  try {
    const loginBtn = document.getElementById('loginBtn');
    if (loginBtn) {
      loginBtn.innerHTML = `👤 ${user.displayName || user.email.split('@')[0]} <span style="font-size:12px;">🟢</span>`;
    }

    const userGreeting = document.getElementById('userGreeting');
    if (userGreeting) {
      userGreeting.classList.remove('hidden');
      const homeUsername = document.getElementById('homeUsername');
      if (homeUsername) homeUsername.textContent = user.displayName || user.email;
    }
  } catch (err) {
    console.error('Error updating UI on auth:', err);
  }
}

// ==================== HELPER: UPDATE UI ON LOGOUT ====================
function updateUserUIOnLogout() {
  try {
    const loginBtn = document.getElementById('loginBtn');
    if (loginBtn) {
      loginBtn.innerHTML = 'Login';
    }

    const userGreeting = document.getElementById('userGreeting');
    if (userGreeting) {
      userGreeting.classList.add('hidden');
    }
  } catch (err) {
    console.error('Error updating UI on logout:', err);
  }
}

// ==================== EXPORT FIREBASE INSTANCES ====================
window.firebaseApp = firebaseApp;
window.auth = auth;
window.db = db;

// ==================== FIRESTORE HELPERS ====================

/**
 * Add a document to a Firestore collection
 * @param {string} collectionName - Collection name
 * @param {object} data - Document data
 * @param {string} docId - (Optional) Document ID
 * @returns {Promise<string>} - Document ID
 */
window.addDocument = async (collectionName, data, documentId) => {
  try {
    const baseUrl = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') 
      ? 'http://localhost:3000' 
      : '';

    // Attempt MongoDB for core collections
    if (['products', 'posts', 'orders', 'users', 'enquiries'].includes(collectionName)) {
        const res = await fetch(`${baseUrl}/api/${collectionName}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-user-role': window.currentUserType || 'user' },
            body: JSON.stringify(data)
        });
        if (res.ok) return await res.json();
    }

    // Fallback to Firestore
    if (!db) throw new Error('Firestore not initialized');
    if (documentId) {
      await db.collection(collectionName).doc(documentId).set(data);
      return { id: documentId, ...data };
    } else {
      const docRef = await db.collection(collectionName).add(data);
      return { id: docRef.id, ...data };
    }
  } catch (error) {
    console.error(`❌ Error adding document to ${collectionName}:`, error);
    throw error;
  }
};

/**
 * Get a document from Firestore
 * @param {string} collectionName - Collection name
 * @param {string} docId - Document ID
 * @returns {Promise<object>} - Document data with ID
 */
window.getDocument = async (collectionName, docId) => {
  if (!db) {
    throw new Error('Firestore not initialized');
  }

  try {
    const doc = await db.collection(collectionName).doc(docId).get();
    if (doc.exists) {
      console.log(`✅ Document retrieved from ${collectionName}:`, docId);
      return { id: doc.id, ...doc.data() };
    } else {
      console.warn(`⚠️ No document found in ${collectionName}:`, docId);
      return null;
    }
  } catch (error) {
    console.error(`❌ Error getting document from ${collectionName}:`, error);
    throw error;
  }
};

/**
 * Update a document in Firestore
 * @param {string} collectionName - Collection name
 * @param {string} docId - Document ID
 * @param {object} data - Update data
 * @returns {Promise<void>}
 */
window.updateDocument = async (collectionName, docId, data) => {
  try {
    const baseUrl = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') 
      ? 'http://localhost:3000' 
      : '';

    // Attempt MongoDB for profile synchronization
    if (collectionName === 'users') {
        const res = await fetch(`${baseUrl}/api/users`, {
            method: 'POST', // The users endpoint handles upsert
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ uid: docId, ...data })
        });
        if (res.ok) return await res.json();
    }

    // Fallback to Firestore
    if (!db) throw new Error('Firestore not initialized');
    await db.collection(collectionName).doc(docId).update({
      ...data,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    console.log(`✅ Document updated in ${collectionName}:`, docId);
  } catch (error) {
    console.error(`❌ Error updating document in ${collectionName}:`, error);
    throw error;
  }
};

/**
 * Delete a document from Firestore
 * @param {string} collectionName - Collection name
 * @param {string} docId - Document ID
 * @returns {Promise<void>}
 */
window.deleteDocument = async (collectionName, docId) => {
  try {
    const baseUrl = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') 
      ? 'http://localhost:3000' 
      : '';

    // Attempt MongoDB delete for core items
    if (['products', 'posts', 'enquiries'].includes(collectionName)) {
        const res = await fetch(`${baseUrl}/api/${collectionName}/${docId}`, {
            method: 'DELETE',
            headers: { 'x-admin-token': 'super-secret-admin-key' }
        });
        if (res.ok) {
            console.log(`✅ Document deleted from MongoDB ${collectionName}:`, docId);
            return true;
        }
    }

    // Fallback to Firestore
    if (!db) throw new Error('Firestore not initialized');
    await db.collection(collectionName).doc(docId).delete();
    console.log(`✅ Document deleted from Firestore ${collectionName}:`, docId);
    return true;
  } catch (error) {
    console.error(`❌ Error deleting document from ${collectionName}:`, error);
    throw error;
  }
};

/**
 * Query documents from Firestore
 * @param {string} collectionName - Collection name
 * @param {string} field - Field to query
 * @param {string} operator - Comparison operator (==, <, >, <=, >=, !=)
 * @param {*} value - Value to compare
 * @returns {Promise<array>} - Array of documents
 */
window.queryDocuments = async (collectionName, field, operator, value) => {
  if (!db) {
    throw new Error('Firestore not initialized');
  }

  try {
    let query = db.collection(collectionName).where(field, operator, value);
    const snapshot = await query.get();
    const documents = [];
    snapshot.forEach(doc => {
      documents.push({ id: doc.id, ...doc.data() });
    });
    console.log(`✅ Query executed on ${collectionName}:`, documents.length, 'documents found');
    return documents;
  } catch (error) {
    console.error(`❌ Error querying ${collectionName}:`, error);
    throw error;
  }
};

/**
 * Get all documents from a collection
 * @param {string} collectionName - Collection name
 * @returns {Promise<array>} - Array of documents
 */
window.getAllDocuments = async (collectionName) => {
  try {
    const baseUrl = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') 
      ? 'http://localhost:3000' 
      : '';
    
    // Attempt MongoDB first for core collections
    if (['products', 'posts', 'orders', 'users', 'enquiries'].includes(collectionName)) {
        const res = await fetch(`${baseUrl}/api/${collectionName}`);
        if (res.ok) {
            const data = await res.json();
            return data.map(item => ({ ...item, id: item._id || item.id }));
        }
    }

    // Fallback to Firestore
    if (!db) throw new Error('Firestore not initialized');
    const snapshot = await db.collection(collectionName).get();
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error(`❌ Error getting ${collectionName}:`, error);
    throw error;
  }
};

// ==================== AUTHENTICATION HELPERS ====================

/**
 * Register a new user with Role
 * @param {string} email - User email
 * @param {string} password - User password
 * @param {string} displayName - User display name
 * @param {string} userType - 'farmer' or 'buyer'
 * @returns {Promise<object>} - User object
 */
window.registerUser = async (email, password, displayName, userType = 'buyer') => {
  if (!auth) {
    throw new Error('Authentication not initialized');
  }

  try {
    const userCredential = await auth.createUserWithEmailAndPassword(email, password);
    const user = userCredential.user;

    // Set display name
    await user.updateProfile({ displayName });

    // Save role to Firestore
    await addDocument('users', {
      uid: user.uid,
      email: email,
      displayName: displayName,
      userType: userType,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    }, user.uid);

    console.log('✅ User registered with role:', userType);
    return user;
  } catch (error) {
    console.error('❌ Registration error:', error.message);
    throw error;
  }
};

/**
 * Login user
 * @param {string} email - User email
 * @param {string} password - User password
 * @returns {Promise<object>} - User object
 */
window.loginUser = async (email, password) => {
  if (!auth) {
    throw new Error('Authentication not initialized');
  }

  try {
    const userCredential = await auth.signInWithEmailAndPassword(email, password);
    console.log('✅ User logged in:', email);
    return userCredential.user;
  } catch (error) {
    console.error('❌ Login error:', error.message);
    throw error;
  }
};

/**
 * Login with Google
 * @returns {Promise<object>} - User object
 */
window.loginWithGoogle = async (role = 'buyer') => {
  if (!auth) {
    throw new Error('Authentication not initialized');
  }

  try {
    const provider = new firebase.auth.GoogleAuthProvider();
    const result = await auth.signInWithPopup(provider);
    const user = result.user;

    // Sync user to Firestore if needed
    const userDoc = await getDocument('users', user.uid);
    if (!userDoc) {
      await addDocument('users', {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        userType: role, // Keeping role as variable name but saving as userType
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      }, user.uid);
      window.currentUserType = role;
    } else {
      window.currentUserType = userDoc.userType || userDoc.role || 'buyer';
    }

    console.log('✅ Google Login successful:', user.email);
    return user;
  } catch (error) {
    console.error('❌ Google Login error:', error.message);
    throw error;
  }
};

/**
 * Logout user
 * @returns {Promise<void>}
 */
window.logoutUser = async () => {
  if (!auth) {
    throw new Error('Authentication not initialized');
  }

  try {
    await auth.signOut();
    console.log('✅ User logged out');
  } catch (error) {
    console.error('❌ Logout error:', error.message);
    throw error;
  }
};

/**
 * Send password reset email
 * @param {string} email - User email
 * @returns {Promise<void>}
 */
window.resetPassword = async (email) => {
  if (!auth) {
    throw new Error('Authentication not initialized');
  }

  try {
    await auth.sendPasswordResetEmail(email);
    console.log('✅ Password reset email sent to:', email);
  } catch (error) {
    console.error('❌ Password reset error:', error.message);
    throw error;
  }
};

/**
 * Get current user
 * @returns {object|null} - Current user or null
 */
window.getCurrentUser = () => {
  return auth ? auth.currentUser : null;
};

/**
 * Test Firebase connection
 * @returns {Promise<object>} - Connection status
 */
window.testFirebaseConnection = async () => {
  console.log('🔧 Testing Firebase connection...');

  const status = {
    firebaseLoaded: typeof firebase !== 'undefined',
    appInitialized: firebaseApp !== null,
    authInitialized: auth !== null,
    firestoreInitialized: db !== null,
    projectId: firebaseConfig.projectId,
    timestamp: new Date().toISOString()
  };

  console.table(status);

  // Try a simple Firestore read
  if (db) {
    try {
      await db.collection('_test').doc('_test').set({ test: true });
      console.log('✅ Firestore write test: SUCCESS');
      status.firestoreWrite = 'SUCCESS';
    } catch (error) {
      console.error('❌ Firestore write test failed:', error.message);
      status.firestoreWrite = 'FAILED: ' + error.message;
    }
  }

  return status;
};

// ==================== AUTO-TEST ON LOAD ====================
window.addEventListener('load', () => {
  console.log('========================================');
  console.log('🌾 FarmerHub Firebase Connection');
  console.log('========================================');

  if (firebaseApp && auth && db) {
    console.log('✅ All Firebase services initialized');
    console.log('📍 Project:', firebaseConfig.projectId);
    console.log('========================================');
  } else {
    console.error('❌ Firebase initialization incomplete');
    console.log('firebaseApp:', firebaseApp);
    console.log('auth:', auth);
    console.log('db:', db);
  }
});
