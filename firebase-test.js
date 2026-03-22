/**
 * ========================================
 * FIREBASE CONNECTION TEST
 * Run this to verify your Firebase setup
 * ========================================
 * 
 * Copy the code below and paste it in browser console (F12 → Console)
 * Then type: runFirebaseTests()
 */

async function runFirebaseTests() {
  console.clear();
  console.log('========================================');
  console.log('🧪 FARMERHUB FIREBASE CONNECTION TEST');
  console.log('========================================\n');
  
  const results = {
    timestamp: new Date().toISOString(),
    tests: {},
    summary: {
      passed: 0,
      failed: 0,
      warnings: 0
    }
  };
  
  // ==================== TEST 1: SDK LOADED ====================
  console.log('TEST 1: Firebase SDK Loaded');
  try {
    if (typeof firebase !== 'undefined') {
      console.log('✅ Firebase SDK loaded');
      results.tests.sdkLoaded = 'PASS';
      results.summary.passed++;
    } else {
      console.error('❌ Firebase SDK not loaded');
      results.tests.sdkLoaded = 'FAIL: SDK not defined';
      results.summary.failed++;
    }
  } catch (err) {
    console.error('❌ Error checking SDK:', err);
    results.tests.sdkLoaded = 'FAIL: ' + err.message;
    results.summary.failed++;
  }
  
  // ==================== TEST 2: APP INITIALIZED ====================
  console.log('\nTEST 2: Firebase App Initialized');
  try {
    if (window.firebaseApp !== null) {
      console.log('✅ Firebase app initialized');
      console.log('   Project ID:', window.firebaseApp.options.projectId);
      results.tests.appInitialized = 'PASS';
      results.summary.passed++;
    } else {
      console.error('❌ Firebase app not initialized');
      results.tests.appInitialized = 'FAIL: firebaseApp is null';
      results.summary.failed++;
    }
  } catch (err) {
    console.error('❌ Error checking app:', err);
    results.tests.appInitialized = 'FAIL: ' + err.message;
    results.summary.failed++;
  }
  
  // ==================== TEST 3: AUTH INITIALIZED ====================
  console.log('\nTEST 3: Authentication Ready');
  try {
    if (window.auth !== null) {
      console.log('✅ Authentication service initialized');
      const user = window.auth.currentUser;
      if (user) {
        console.log('   Current user:', user.email);
        results.tests.authReady = 'PASS (User logged in)';
      } else {
        console.log('   No user currently logged in (normal)');
        results.tests.authReady = 'PASS (No user logged in)';
      }
      results.summary.passed++;
    } else {
      console.error('❌ Authentication service not initialized');
      results.tests.authReady = 'FAIL: auth is null';
      results.summary.failed++;
    }
  } catch (err) {
    console.error('❌ Error checking auth:', err);
    results.tests.authReady = 'FAIL: ' + err.message;
    results.summary.failed++;
  }
  
  // ==================== TEST 4: FIRESTORE INITIALIZED ====================
  console.log('\nTEST 4: Firestore Ready');
  try {
    if (window.db !== null) {
      console.log('✅ Firestore database initialized');
      results.tests.firestoreReady = 'PASS';
      results.summary.passed++;
    } else {
      console.error('❌ Firestore database not initialized');
      results.tests.firestoreReady = 'FAIL: db is null';
      results.summary.failed++;
    }
  } catch (err) {
    console.error('❌ Error checking Firestore:', err);
    results.tests.firestoreReady = 'FAIL: ' + err.message;
    results.summary.failed++;
  }
  
  // ==================== TEST 5: FIREBASE FUNCTIONS AVAILABLE ====================
  console.log('\nTEST 5: Helper Functions Available');
  const functions = [
    'addDocument',
    'getDocument',
    'updateDocument',
    'deleteDocument',
    'queryDocuments',
    'getAllDocuments',
    'registerUser',
    'loginUser',
    'logoutUser',
    'resetPassword',
    'getCurrentUser',
    'testFirebaseConnection'
  ];
  
  let allFunctionsAvailable = true;
  functions.forEach(funcName => {
    if (typeof window[funcName] === 'function') {
      console.log(`  ✅ ${funcName}`);
    } else {
      console.error(`  ❌ ${funcName} not found`);
      allFunctionsAvailable = false;
      results.summary.failed++;
    }
  });
  
  if (allFunctionsAvailable) {
    console.log('✅ All helper functions available');
    results.tests.helperFunctions = 'PASS';
    results.summary.passed++;
  } else {
    console.error('❌ Some helper functions missing');
    results.tests.helperFunctions = 'FAIL: Missing functions';
  }
  
  // ==================== TEST 6: SAMPLE FIRESTORE READ ====================
  console.log('\nTEST 6: Firestore Read Test');
  try {
    const testDocs = await window.db
      .collection('_test')
      .limit(1)
      .get();
    
    console.log('✅ Firestore read successful');
    console.log(`   Collections accessible: YES`);
    results.tests.firestoreRead = 'PASS';
    results.summary.passed++;
  } catch (err) {
    if (err.message.includes('Permission denied')) {
      console.warn('⚠️ Firestore read permission denied (check security rules)');
      results.tests.firestoreRead = 'WARN: Permission denied';
      results.summary.warnings++;
    } else {
      console.error('❌ Firestore read failed:', err.message);
      results.tests.firestoreRead = 'FAIL: ' + err.message;
      results.summary.failed++;
    }
  }
  
  // ==================== TEST 7: DISPLAY TEST RESULTS ====================
  console.log('\n========================================');
  console.log('📊 TEST RESULTS SUMMARY');
  console.log('========================================');
  console.log(`✅ Passed: ${results.summary.passed}`);
  console.log(`❌ Failed: ${results.summary.failed}`);
  console.log(`⚠️  Warnings: ${results.summary.warnings}`);
  
  if (results.summary.failed === 0) {
    console.log('\n🎉 All critical tests passed!');
    console.log('Your Firebase connection is ready to use.');
  } else {
    console.log('\n⚠️ Some tests failed. Check errors above.');
  }
  
  console.log('\n========================================');
  console.log('📚 NEXT STEPS');
  console.log('========================================');
  
  if (results.summary.failed === 0) {
    console.log(`
1. Set up Firestore Security Rules:
   https://console.firebase.google.com/project/farmer-3a2d1/firestore/rules
   
2. Create collections in Firestore:
   - farmers
   - crops
   - users
   - community
   - orders
   
3. Start using Firebase functions:
   - registerUser(email, password, name)
   - loginUser(email, password)
   - addDocument('farmers', data)
   - getDocument('farmers', docId)
   
4. See FIREBASE_CHEATSHEET.js for code examples
5. See FIREBASE_SETUP.md for detailed documentation
    `);
  } else {
    console.log(`
Troubleshooting Steps:
1. Check that Firebase scripts load in correct order (head, then body)
2. Verify firebase-config.js is loaded AFTER Firebase SDK
3. Check browser console for errors above
4. Refresh page and try again
5. Check Firebase project configuration
    `);
  }
  
  console.log('========================================\n');
  console.table(results.tests);
  
  return results;
}

// Make it easy to run from console
console.log('💡 Tip: Type runFirebaseTests() to run diagnostics');
console.log('💡 Tip: Type testFirebaseConnection() for quick status check');
