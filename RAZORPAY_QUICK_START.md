# Razorpay Integration - Quick Start

## ✅ What Was Set Up

1. **razorpay-config.js** - Payment helper functions
2. **Updated server.js** - Added 5 payment endpoints  
3. **Updated .env & .env.example** - Razorpay credentials template

---

## 🚀 Quick Setup (5 minutes)

### Step 1: Get Razorpay API Keys
- Go to https://dashboard.razorpay.com/app/settings/api-keys
- Copy **Key ID** and **Key Secret**

### Step 2: Update .env File
Edit `.env` in html/ directory:
```
RAZORPAY_KEY_ID=rzp_test_xxxxx...
RAZORPAY_KEY_SECRET=xxxxx...
```

### Step 3: Add to HTML
Add Razorpay checkout script to your HTML:
```html
<script src="https://checkout.razorpay.com/v1/checkout.js"></script>
```

### Step 4: Test Payment
```javascript
// Create order
fetch('/api/create-order', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    amount: 50000,  // ₹500 in paise
    currency: 'INR',
    receipt: 'order_123'
  })
})
.then(r => r.json())
.then(data => console.log('Order created:', data))
```

---

## 💳 5 Payment Endpoints

| Endpoint | Purpose |
|----------|---------|
| `POST /api/create-order` | Create payment order |
| `POST /api/verify-payment` | Verify payment signature |
| `POST /api/get-payment` | Get payment details |
| `POST /api/get-order` | Get order details |
| `POST /api/refund-payment` | Refund payment |

---

## 📱 Complete Payment Flow Example

```html
<button onclick="startPayment(500)">Pay ₹500</button>

<script src="https://checkout.razorpay.com/v1/checkout.js"></script>
<script>
async function startPayment(amount) {
  try {
    // 1. Create order
    const orderRes = await fetch('/api/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: amount * 100,  // Convert ₹ to paise
        currency: 'INR'
      })
    });
    
    const orderData = await orderRes.json();
    const options = {
      key: orderData.keyId,
      amount: amount * 100,
      currency: 'INR',
      order_id: orderData.orderId,
      name: 'FarmerHub',
      handler: async (response) => {
        // 2. Verify payment
        const verifyRes = await fetch('/api/verify-payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId: orderData.orderId,
            paymentId: response.razorpay_payment_id,
            signature: response.razorpay_signature
          })
        });
        
        const result = await verifyRes.json();
        if (result.verified) {
          alert('✅ Payment successful!');
          // Save order to Firestore
          // Send confirmation email
        }
      }
    };
    
    // 3. Open checkout
    const razorpay = new Razorpay(options);
    razorpay.open();
  } catch (err) {
    console.error('Payment error:', err);
  }
}
</script>
```

---

## 🧪 Test Cards

Use these test cards when testing (Razorpay test mode):

- **Visa:** 4111 1111 1111 1111
- **Mastercard:** 5555 5555 5555 4444
- **Any CVV:** 123
- **Any Expiry:** 12/25

All test payments will succeed.

---

## 📊 Features Available

✅ **Payments** - Accept one-time payments
✅ **Refunds** - Full and partial refunds
✅ **Recurring** - Set up subscription payments
✅ **Invoices** - Send payment invoices
✅ **Webhooks** - Real-time payment events
✅ **Analytics** - Payment reports and analysis
✅ **Settlement** - Daily to monthly payouts

---

## 🔒 Security Notes

✅ Signature verification prevents fraud
✅ API keys stored in .env (not committed)
✅ Secrets never exposed to frontend
✅ Amounts validated on backend

---

## 📞 Next Steps

1. **For Full Guide:** See [RAZORPAY_SETUP.md](RAZORPAY_SETUP.md)
2. **Get API Keys:** https://dashboard.razorpay.com/app/settings/api-keys
3. **Test Payment:** Use test cards above
4. **Go Live:** Switch to live keys (rzp_live_xxx)
5. **Add Webhooks:** Track payments in real-time (optional)

---

## ✅ Checklist

- [ ] Create Razorpay account
- [ ] Get test API keys
- [ ] Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to .env
- [ ] Add Razorpay checkout.js to your HTML
- [ ] Test with test cards
- [ ] Integrate with your app
- [ ] Switch to live keys for production
