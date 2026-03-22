# Razorpay Payment Integration Guide

Razorpay is a leading payment gateway in India. This guide shows how to integrate Razorpay with FarmerHub for accepting payments.

## 📋 Setup Steps

### Step 1: Create Razorpay Account
1. Visit https://razorpay.com/accounts/register/
2. Sign up with your business email
3. Complete KYC verification (required for live mode)
4. Go to **Settings** → **API Keys**
5. Copy your **Key ID** and **Key Secret**

### Step 2: Update .env File
Create or update `.env` in the `html/` directory:

```
RAZORPAY_KEY_ID=rzp_live_xxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxx
```

**Important:** 
- Use `rzp_test_` prefix for testing
- Use `rzp_live_` prefix for production
- Never commit `.env` to git

### Step 3: Razorpay Already Added
✅ `razorpay` package (v2.9.6) is already installed
✅ `razorpay-config.js` created with all helper functions
✅ 5 payment endpoints added to `server.js`

---

## 🚀 Using Razorpay in Your App

### Available Functions

```javascript
// Create payment order
await createOrder(amount, currency, options)

// Verify payment signature
verifyPaymentSignature(orderId, paymentId, signature)

// Get payment details
await getPaymentDetails(paymentId)

// Get order details
await getOrderDetails(orderId)

// Refund payment
await refundPayment(paymentId, amount)

// Create customer (for recurring payments)
await createCustomer(email, contact, gstin)
```

### Example: Create Order & Accept Payment

```html
<!-- HTML -->
<button onclick="startPayment(500)">Pay ₹500</button>

<script>
async function startPayment(amount) {
  try {
    // Step 1: Create order on backend
    const orderRes = await fetch('/api/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: amount * 100,  // Convert to paise
        currency: 'INR',
        receipt: `crop_order_${Date.now()}`
      })
    });
    
    const { orderId, keyId } = await orderRes.json();
    
    // Step 2: Open Razorpay payment modal
    const options = {
      key: keyId,  // Your Razorpay Key ID
      amount: amount * 100,
      currency: 'INR',
      name: 'FarmerHub',
      description: 'Crop Order Payment',
      order_id: orderId,
      handler: async function(response) {
        // Step 3: Verify payment on backend
        const verifyRes = await fetch('/api/verify-payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId: orderId,
            paymentId: response.razorpay_payment_id,
            signature: response.razorpay_signature
          })
        });
        
        const result = await verifyRes.json();
        if (result.verified) {
          console.log('✅ Payment successful!', result);
          // Update order status in Firestore
          // Send confirmation email
        } else {
          console.error('❌ Payment verification failed');
        }
      }
    };
    
    // Step 4: Trigger Razorpay checkout
    const razorpay = new Razorpay(options);
    razorpay.open();
  } catch (err) {
    console.error('Error:', err);
  }
}
</script>

<!-- Include Razorpay SDK -->
<script src="https://checkout.razorpay.com/v1/checkout.js"></script>
```

---

## 🔌 API Endpoints

All endpoints expect JSON and return JSON.

### POST `/api/create-order`
Create a payment order.

**Request:**
```json
{
  "amount": 50000,
  "currency": "INR",
  "receipt": "order_12345",
  "notes": {
    "orderId": "CROP123",
    "farmerEmail": "farmer@example.com"
  }
}
```

**Response:**
```json
{
  "success": true,
  "orderId": "order_9F1M3nz0000000",
  "amount": 50000,
  "currency": "INR",
  "keyId": "rzp_live_xxxx..."
}
```

---

### POST `/api/verify-payment`
Verify payment and confirm transaction.

**Request:**
```json
{
  "orderId": "order_9F1M3nz0000000",
  "paymentId": "pay_9F1M3nz0000000",
  "signature": "sha256_hash_from_razorpay"
}
```

**Response:**
```json
{
  "success": true,
  "verified": true,
  "paymentId": "pay_9F1M3nz0000000",
  "amount": 50000,
  "status": "captured",
  "method": "card"
}
```

---

### POST `/api/get-payment`
Get payment details.

**Request:**
```json
{
  "paymentId": "pay_9F1M3nz0000000"
}
```

**Response:**
```json
{
  "success": true,
  "paymentId": "pay_9F1M3nz0000000",
  "amount": 50000,
  "currency": "INR",
  "status": "captured",
  "method": "card",
  "email": "buyer@example.com",
  "contact": "9876543210",
  "createdAt": "2024-03-05T10:30:00Z"
}
```

---

### POST `/api/get-order`
Get order details.

**Request:**
```json
{
  "orderId": "order_9F1M3nz0000000"
}
```

**Response:**
```json
{
  "success": true,
  "orderId": "order_9F1M3nz0000000",
  "amount": 50000,
  "currency": "INR",
  "status": "paid",
  "paymentCount": 1,
  "createdAt": "2024-03-05T10:30:00Z"
}
```

---

### POST `/api/refund-payment`
Refund a payment (full or partial).

**Request:**
```json
{
  "paymentId": "pay_9F1M3nz0000000",
  "amount": 25000
}
```

**Response:**
```json
{
  "success": true,
  "refundId": "rfnd_9F1M3nz0000000",
  "amount": 25000,
  "status": "processed",
  "paymentId": "pay_9F1M3nz0000000"
}
```

---

### POST `/api/create-customer`
Create a customer for recurring payments.

**Request:**
```json
{
  "email": "farmer@example.com",
  "contact": "9876543210",
  "gstin": "18AADCT1239P1Z0"
}
```

**Response:**
```json
{
  "success": true,
  "customerId": "cust_9F1M3nz0000000",
  "email": "farmer@example.com",
  "contact": "9876543210",
  "createdAt": "2024-03-05T10:30:00Z"
}
```

---

## 💳 Payment Method Support

Razorpay supports:
- ✅ Credit Cards (Visa, Mastercard, American Express)
- ✅ Debit Cards
- ✅ Net Banking (all major Indian banks)
- ✅ UPI (Google Pay, PhonePe, Paytm)
- ✅ Wallets (Paytm, AmazonPay, Freecharge)
- ✅ EMI options

---

## 🧪 Testing

### Test Cards

| Card Type | Number | CVV | Expiry |
|-----------|--------|-----|--------|
| Visa | 4111 1111 1111 1111 | 123 | 12/25 |
| Mastercard | 5555 5555 5555 4444 | 123 | 12/25 |
| Amex | 3782 822463 10005 | 1234 | 12/25 |

### Test Via Terminal

```bash
# Create order
curl -X POST http://localhost:3000/api/create-order \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 50000,
    "currency": "INR",
    "receipt": "test_order_001"
  }'

# Response includes orderId to use in payment
```

---

## 🔐 Security Best Practices

1. **Never expose secrets** - Keep Key Secret in `.env` only
2. **Verify signatures** - Always verify payment signature on backend
3. **Use HTTPS** - Always use HTTPS in production
4. **Validate amounts** - Verify amount matches before processing
5. **Store securely** - Don't store payment IDs in localStorage
6. **Error handling** - Handle payment failures gracefully

---

## 📊 Integration Workflow

```
User clicks "Pay"
        ↓
Create Order (backend) → Get orderId
        ↓
Open Razorpay Modal (frontend)
        ↓
User enters payment details & authorizes
        ↓
Razorpay processes payment
        ↓
User redirected with paymentId & signature
        ↓
Verify Signature (backend)
        ↓
Update Order Status in Firestore
        ↓
Send Confirmation Email
        ↓
Show Success To User
```

---

## ❌ Troubleshooting

| Issue | Solution |
|-------|----------|
| `Razorpay not configured` | Check .env has RAZORPAY_KEY_ID and KEY_SECRET |
| `Invalid API Key` | Verify key from https://dashboard.razorpay.com/app/settings/api-keys |
| `Signature verification failed` | Ensure correct key_secret, check order_id format |
| `Payment stuck` | Check order status in Razorpay dashboard |
| `Cannot open checkout modal` | Ensure Razorpay checkout.js is loaded |

---

## 📞 Resources

- **Razorpay Dashboard:** https://dashboard.razorpay.com
- **API Documentation:** https://razorpay.com/docs
- **Checkout Integration:** https://razorpay.com/docs/checkout/integrate-web/
- **Test Credentials:** Settings → Test Keys (toggle)
- **Support:** https://razorpay.com/support

---

## ✅ Checklist

- [ ] Create Razorpay account at https://razorpay.com
- [ ] Get API keys (test & live)
- [ ] Update .env with RAZORPAY_KEY_ID and KEY_SECRET
- [ ] Include Razorpay checkout.js in HTML
- [ ] Test payment with test cards
- [ ] Implement payment success handler
- [ ] Integrate with Firestore order tracking
- [ ] Add email confirmation after payment
- [ ] Switch to live keys in production
- [ ] Set up webhook for payment events (optional)
