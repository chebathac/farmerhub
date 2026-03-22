# Firebase Integration Guide for FarmerHub

## Overview
This document provides complete instructions for integrating Firebase with your FarmerHub agricultural marketplace application.

---

## 1. Firebase Project Setup

### Project Details
- **Project ID**: farmer-3a2d1
- **Auth Domain**: farmer-3a2d1.firebaseapp.com
- **Storage Bucket**: farmer-3a2d1.firebasestorage.app
- **Messaging Sender ID**: 631674212907
- **App ID**: 1:631674212907:web:a3412df0ba76c5df4dd06e
- **Measurement ID**: G-HK0NWSHZK7

### Configuration in index.html
The Firebase configuration has been added to your `index.html` file. The SDKs included are:
- Firebase App (Core)
- Firebase Authentication (Compat)
- Firebase Firestore (Compat)

---

## 2. Validation Functions

### Location
All validation functions are in: `firebaseValidation.js`

### Available Validation Functions

#### Email Validation
```javascript
validateEmail(email)
// Returns: boolean
// Example:
if (validateEmail("user@example.com")) {
    // Valid email
}
```

#### Password Validation
```javascript
validatePassword(password)
// Returns: { isValid: boolean, message: array, strength: string }
// Checks for:
// - Minimum 8 characters
// - At least one uppercase letter
// - At least one lowercase letter
// - At least one number
// - At least one special character (!@#$%^&*)
// Example:
const result = validatePassword("MyPass123!");
if (result.isValid) {
    console.log("Password strength:", result.strength); // "strong", "medium", or "weak"
} else {
    console.log("Errors:", result.message);
}
```

#### Phone Number Validation
```javascript
validatePhoneNumber(phone)
// Returns: boolean
// Supports Indian phone numbers (10 digits starting with 6-9)
// Example:
if (validatePhoneNumber("9876543210")) {
    // Valid phone number
}
```

#### Farmer Registration Validation
```javascript
validateFarmerRegistration(formData)
// Returns: { isValid: boolean, errors: object }
// Validates: name, email, password, phone, farmerType, state, landArea
// Example:
const formData = {
    name: "Ram Kumar",
    email: "ram@example.com",
    password: "MyPass123!",
    phone: "9876543210",
    farmerType: "individual",
    state: "Tamil Nadu",
    landArea: 5
};
const validation = validateFarmerRegistration(formData);
if (!validation.isValid) {
    console.log(validation.errors);
}
```

#### Buyer Registration Validation
```javascript
validateBuyerRegistration(formData)
// Returns: { isValid: boolean, errors: object }
// Validates: name, email, password, phone, businessType, city
// Example:
const formData = {
    name: "Rajesh Sharma",
    email: "rajesh@example.com",
    password: "MyPass123!",
    phone: "9876543210",
    businessType: "Wholesale Distributor",
    city: "Chennai"
};
const validation = validateBuyerRegistration(formData);
```

#### Product Listing Validation
```javascript
validateProductListing(productData)
// Returns: { isValid: boolean, errors: object }
// Validates: name, category, price, quantity, description, unit
// Example:
const productData = {
    name: "Basmati Rice",
    category: "Grains",
    price: 150.00,
    quantity: 100,
    description: "Premium quality basmati rice harvested this season",
    unit: "kg"
};
const validation = validateProductListing(productData);
```

#### Cart Item Validation
```javascript
validateCartItem(cartItem)
// Returns: { isValid: boolean, message: string }
// Example:
const cartItem = {
    productId: "prod_123",
    quantity: 5,
    price: 150,
    farmerId: "farmer_456"
};
const validation = validateCartItem(cartItem);
```

#### Order Validation
```javascript
validateOrder(orderData)
// Returns: { isValid: boolean, errors: object }
// Validates: items, deliveryAddress, totalAmount, paymentMethod
// Example:
const orderData = {
    items: [{ productId: "1", quantity: 2 }],
    deliveryAddress: "123 Main St, City",
    totalAmount: 300,
    paymentMethod: "Online"
};
const validation = validateOrder(orderData);
```

#### Input Sanitization
```javascript
sanitizeInput(input)
// Returns: sanitized string (XSS protection)
// Example:
const userInput = "<script>alert('xss')</script>";
const safe = sanitizeInput(userInput); // Safe for display
```

#### Phone Number Formatting
```javascript
formatPhoneNumber(phone)
// Returns: formatted phone string with +91 prefix
// Example:
formatPhoneNumber("9876543210") // Returns: "+919876543210"
```

---

## 3. Firebase Security Rules

### Location
All security rules are in: `firebaseRules.txt`

### How to Apply Rules
1. Go to your Firebase Console
2. Navigate to: **Firestore Database > Rules**
3. Copy all content from `firebaseRules.txt`
4. Paste into the Rules editor
5. Click **Publish**

### Rule Sections

#### Users Collection
- Each user can only read/write their own data
- Email and phone validation on creation
- User type must be 'farmer', 'buyer', or 'admin'
- Includes user preferences and notifications subcollections

#### Farmers Collection
- Public read access (all authenticated users can view farmers)
- Only farmer can create/update/delete their profile
- Products subcollection allows farmers to list items
- Sales subcollection tracks farmer transactions

#### Products Collection
- Public read access
- Only farmer owners can create/update/delete
- Reviews subcollection for product ratings
- Rating must be 1-5 stars

#### Orders Collection
- Only buyer and farmer involved can view order details
- Buyers create orders with pending status
- Both buyer and farmer can update order status
- Only pending orders can be deleted
- Tracking subcollection for delivery updates

#### Cart Collection
- Users can only access their own carts
- Items tracked in subcollection

#### Messages & Conversations
- Private messaging between users
- Only involved users can read
- Only sender can edit/delete messages

#### Disease Information
- Only admins can manage disease data
- All users can read

#### Insurance & Loans
- Users can read their own claims/loans
- Only admins can manage plans

#### Notifications & Feedback
- Users can only access their own notifications/feedback

---

## 4. Using Validation in Your Application

### Example: Farmer Registration Form
```javascript
// In your form submit handler
function handleFarmerRegistration(event) {
    event.preventDefault();
    
    const formData = {
        name: document.getElementById('farmerName').value,
        email: document.getElementById('farmerEmail').value,
        password: document.getElementById('farmerPassword').value,
        phone: document.getElementById('farmerPhone').value,
        farmerType: document.getElementById('farmerType').value,
        state: document.getElementById('farmerState').value,
        landArea: parseFloat(document.getElementById('landArea').value)
    };
    
    // Validate
    const validation = validateFarmerRegistration(formData);
    
    if (!validation.isValid) {
        // Display errors
        for (let field in validation.errors) {
            showErrorMessage(field, validation.errors[field]);
        }
        return;
    }
    
    // Proceed with Firebase registration
    firebase.auth().createUserWithEmailAndPassword(formData.email, formData.password)
        .then(userCredential => {
            // Store farmer data in Firestore
            const db = firebase.firestore();
            db.collection('farmers').doc(userCredential.user.uid).set({
                userId: userCredential.user.uid,
                name: formData.name,
                email: formData.email,
                phone: formatPhoneNumber(formData.phone),
                farmerType: formData.farmerType,
                state: formData.state,
                landArea: formData.landArea,
                createdAt: new Date(),
                verified: false,
                rating: 0,
                totalSales: 0
            });
            
            // Show success message
            showSuccessMessage("Registration successful!");
        })
        .catch(error => {
            showErrorMessage("registration", error.message);
        });
}
```

### Example: Product Listing Validation
```javascript
function handleProductSubmit(event) {
    event.preventDefault();
    
    const productData = {
        name: document.getElementById('productName').value,
        category: document.getElementById('productCategory').value,
        price: parseFloat(document.getElementById('productPrice').value),
        quantity: parseInt(document.getElementById('productQuantity').value),
        description: document.getElementById('productDescription').value,
        unit: document.getElementById('productUnit').value
    };
    
    const validation = validateProductListing(productData);
    
    if (!validation.isValid) {
        Object.keys(validation.errors).forEach(field => {
            displayFieldError(field, validation.errors[field]);
        });
        return;
    }
    
    // Create product in Firestore
    const db = firebase.firestore();
    db.collection('products').add({
        farmerId: auth.currentUser.uid,
        name: productData.name,
        category: productData.category,
        price: productData.price,
        quantity: productData.quantity,
        description: sanitizeInput(productData.description),
        unit: productData.unit,
        createdAt: new Date(),
        rating: 0,
        reviews: 0
    }).then(() => {
        showSuccessMessage("Product listed successfully!");
    });
}
```

### Example: Order Validation
```javascript
function handleOrderCheckout(event) {
    event.preventDefault();
    
    const orderData = {
        items: cart,
        deliveryAddress: document.getElementById('address').value,
        totalAmount: calculateTotal(),
        paymentMethod: document.querySelector('input[name="payment"]:checked').value
    };
    
    const validation = validateOrder(orderData);
    
    if (!validation.isValid) {
        console.error("Order validation failed:", validation.errors);
        return;
    }
    
    // Save order to Firestore
    const db = firebase.firestore();
    db.collection('orders').add({
        buyerId: auth.currentUser.uid,
        items: orderData.items,
        deliveryAddress: sanitizeInput(orderData.deliveryAddress),
        totalAmount: orderData.totalAmount,
        paymentMethod: orderData.paymentMethod,
        status: 'pending',
        createdAt: new Date(),
        updatedAt: new Date()
    }).then(docRef => {
        showSuccessMessage("Order placed successfully! Order ID: " + docRef.id);
    });
}
```

---

## 5. Real-time Validation Example

```javascript
// Validate email as user types
document.getElementById('email').addEventListener('blur', function() {
    const email = this.value;
    const emailError = document.getElementById('emailError');
    
    if (!validateEmail(email)) {
        emailError.textContent = "Please enter a valid email address";
        emailError.style.display = 'block';
    } else {
        emailError.style.display = 'none';
    }
});

// Validate password strength as user types
document.getElementById('password').addEventListener('input', function() {
    const password = this.value;
    const result = validatePassword(password);
    const strengthIndicator = document.getElementById('strengthIndicator');
    
    strengthIndicator.textContent = `Strength: ${result.strength.toUpperCase()}`;
    strengthIndicator.style.color = result.strength === 'strong' ? 'green' : 
                                     result.strength === 'medium' ? 'orange' : 'red';
});

// Validate phone as user types
document.getElementById('phone').addEventListener('blur', function() {
    const phone = this.value;
    const phoneError = document.getElementById('phoneError');
    
    if (!validatePhoneNumber(phone)) {
        phoneError.textContent = "Please enter a valid 10-digit phone number";
        phoneError.style.display = 'block';
    } else {
        phoneError.style.display = 'none';
        // Format phone number
        this.value = formatPhoneNumber(phone);
    }
});
```

---

## 6. Security Best Practices

1. **Always validate on client-side AND server-side**
   - Client-side validation: Better UX
   - Server-side validation: Firestore rules ensure security

2. **Never expose sensitive data**
   - Use Firestore rules to prevent unauthorized access
   - Always sanitize user input with `sanitizeInput()`

3. **Password Requirements**
   - Minimum 8 characters
   - Mix of uppercase, lowercase, numbers, and special characters
   - Never log passwords

4. **Phone Number Format**
   - Store with +91 country code
   - Validate 10-digit Indian format

5. **Data Validation**
   - Validate all inputs on client-side
   - Firestore rules validate server-side
   - Type checking for numbers and dates

---

## 7. Testing the Validation

```javascript
// Test email validation
console.log(validateEmail("test@example.com")); // true
console.log(validateEmail("invalid.email")); // false

// Test password validation
const pwd = validatePassword("MyPass123!");
console.log(pwd.isValid); // true
console.log(pwd.strength); // "strong"

// Test phone validation
console.log(validatePhoneNumber("9876543210")); // true
console.log(validatePhoneNumber("1234567890")); // false

// Test farmer registration
const farmerData = {
    name: "John Farmer",
    email: "john@example.com",
    password: "MyPass123!",
    phone: "9876543210",
    farmerType: "individual",
    state: "Tamil Nadu",
    landArea: 10
};
console.log(validateFarmerRegistration(farmerData));
```

---

## 8. Troubleshooting

### Issue: Validation function not found
**Solution**: Make sure `firebaseValidation.js` is loaded AFTER `app.js` in your HTML

### Issue: Firebase authentication not working
**Solution**: 
1. Check Firebase config in index.html is correct
2. Verify project ID matches your Firebase project
3. Enable Authentication in Firebase console

### Issue: Firestore rules blocking writes
**Solution**:
1. Check user is authenticated
2. Verify user has proper userType set
3. Review rule conditions match your data structure
4. Check Firestore console for rule violation details

### Issue: Phone number not formatting
**Solution**: Use `formatPhoneNumber()` after validation

---

## 9. Files Created

1. **firebaseValidation.js** - All validation functions
2. **firebaseRules.txt** - Firestore security rules
3. **index.html** - Updated with Firebase config and validation script
4. **FIREBASE_INTEGRATION_GUIDE.md** - This documentation

---

## 10. Next Steps

1. ✅ Firebase configuration added to index.html
2. ✅ Validation functions available in firebaseValidation.js
3. ⏳ Apply Firestore security rules from firebaseRules.txt
4. ⏳ Integrate validation into your form handlers
5. ⏳ Test validation with sample data
6. ⏳ Deploy to production

---

## Support & Resources

- [Firebase Documentation](https://firebase.google.com/docs)
- [Firestore Security Rules](https://firebase.google.com/docs/firestore/security/get-started)
- [Firebase Authentication](https://firebase.google.com/docs/auth)
- [Firestore Best Practices](https://firebase.google.com/docs/firestore/best-practices)

---

*Last Updated: March 4, 2026*
*FarmerHub Firebase Integration v1.0*
