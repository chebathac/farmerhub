# Resend Integration - Quick Start Guide

## ✅ What Was Set Up

1. **resend-config.js** - Email helper functions
2. **Updated server.js** - Added 4 email endpoints
3. **.env.example** - Configuration template
4. **RESEND_SETUP.md** - Complete setup documentation

---

## 🚀 Quick Start (5 minutes)

### Step 1: Get Resend API Key
- Go to https://resend.com/signin
- Create account and verify email
- Copy your API key from **API Keys** section

### Step 2: Create .env File
```bash
# In html/ directory, copy .env.example to .env
cp .env.example .env
```

Then edit `.env`:
```
OPENAI_API_KEY=sk-...
PORT=3000
RESEND_API_KEY=re_xxxx...   # ← Paste your key here
SENDER_EMAIL=noreply@resend.dev  # ← Or your domain
```

### Step 3: Install Resend
```bash
cd html
npm install resend
```

### Step 4: Start Server
```bash
npm run dev   # or: npm start
```

---

## 📧 Available Email Functions

### In Node.js/Server:
```javascript
// Import
const email = require('./resend-config.js');

// Send welcome email
await email.sendRegistrationEmail('user@email.com', 'John');

// Send password reset
await email.sendPasswordResetEmail('user@email.com', 'https://reset-link...');

// Send order confirmation
await email.sendOrderEmail('user@email.com', 'ORDER123', {
  cropName: 'Tomatoes',
  quantity: 50,  // kg
  amount: 2500,  // ₹
  expectedDelivery: '2024-03-15'
});

// Send custom email
await email.sendEmail('user@email.com', 'Subject', '<h1>HTML Content</h1>');
```

### From Client (JavaScript):
```javascript
// Send registration email
fetch('/api/send-registration-email', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'farmer@example.com',
    displayName: 'John Farmer'
  })
}).then(r => r.json()).then(console.log);

// Send order confirmation email
fetch('/api/send-order-email', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'buyer@example.com',
    orderId: 'ORDER123',
    cropName: 'Tomatoes',
    quantity: 50,
    amount: 2500,
    expectedDelivery: '2024-03-15'
  })
}).then(r => r.json()).then(console.log);
```

---

## 🔌 API Endpoints

All endpoints return JSON:

### POST `/api/send-registration-email`
```json
{
  "email": "user@example.com",
  "displayName": "John"
}
```

### POST `/api/send-password-reset-email`
```json
{
  "email": "user@example.com",
  "resetLink": "https://farmer-3a2d1.web.app/reset?token=abc123"
}
```

### POST `/api/send-order-email`
```json
{
  "email": "user@example.com",
  "orderId": "ORDER123",
  "cropName": "Tomatoes",
  "quantity": 50,
  "amount": 2500,
  "expectedDelivery": "2024-03-15"
}
```

### POST `/api/send-email` (Generic)
```json
{
  "to": "user@example.com",
  "subject": "Your Subject",
  "html": "<h1>HTML Content</h1>"
}
```

---

## 🧪 Test It

### In Terminal:
```bash
# Test registration email
curl -X POST http://localhost:3000/api/send-registration-email \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","displayName":"Test User"}'

# Output:
# {"success":true,"message":"Welcome email sent","emailId":"123abc"}
```

### In Browser Console:
```javascript
// Test sending order email
fetch('/api/send-order-email', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'test@example.com',
    orderId: 'ORD123',
    cropName: 'Wheat',
    quantity: 100,
    amount: 5000,
    expectedDelivery: '2024-03-20'
  })
})
.then(r => r.json())
.then(data => console.log('Email sent:', data))
```

---

## 📱 Integration Examples

### Example 1: Send Email After Registration
```javascript
// In your signup handler
async function handleSignup(email, password, name) {
  try {
    // Register user with Firebase
    const user = await registerUser(email, password, name);
    
    // Send welcome email
    const response = await fetch('/api/send-registration-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, displayName: name })
    });
    
    if (response.ok) {
      console.log('✅ Welcome email sent!');
    }
  } catch (error) {
    console.error('❌ Error:', error);
  }
}
```

### Example 2: Send Email After Order
```javascript
// In your order completion handler
async function completeOrder(orderId, buyerEmail, orderDetails) {
  try {
    // Save order to Firestore
    await addDocument('orders', {
      id: orderId,
      ...orderDetails
    });
    
    // Send confirmation email
    const response = await fetch('/api/send-order-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: buyerEmail,
        orderId: orderId,
        cropName: orderDetails.cropName,
        quantity: orderDetails.quantity,
        amount: orderDetails.totalPrice,
        expectedDelivery: orderDetails.deliveryDate
      })
    });
    
    if (response.ok) {
      console.log('✅ Order confirmation sent!');
    }
  } catch (error) {
    console.error('❌ Error:', error);
  }
}
```

---

## 📊 Check Email Status

After sending an email via your code, Resend returns an `emailId`:

```javascript
// Get email status
const emailId = 'result.id';  // from response
// Check status in Resend dashboard: https://app.resend.com
```

---

## ❌ Troubleshooting

| Problem | Solution |
|---------|----------|
| `RESEND_API_KEY not set` | Check `.env` file in html/ directory |
| `Module not found: resend` | Run `npm install resend` in html/ |
| `Email not received` | Check spam folder, verify recipient |
| `401 Unauthorized` | API key is invalid or expired |
| `Sender domain not verified` | Use `noreply@resend.dev` for testing |

---

## ✅ Checklist

- [ ] Created Resend account
- [ ] Got API key from https://resend.com/api-keys
- [ ] Created `.env` file with RESEND_API_KEY
- [ ] Ran `npm install resend`
- [ ] Started server: `npm run dev`
- [ ] Tested an email endpoint
- [ ] Integrated with signup flow
- [ ] Integrated with password reset
- [ ] Integrated with order confirmation

---

## 📚 Learn More

- **Full Setup Guide:** See RESEND_SETUP.md
- **Resend Docs:** https://resend.com/docs
- **API Reference:** https://resend.com/docs/api-reference
