# Resend Email Integration Guide

Resend is a modern email delivery service perfect for transactional emails. This guide shows how to integrate Resend with FarmerHub.

## 📋 Setup Steps

### Step 1: Sign Up for Resend
1. Visit https://resend.com
2. Sign up with your email
3. Verify your email address
4. Go to **API Keys** section
5. Create a new API Key (copy it, you'll need it)

### Step 2: Update .env File
Create or update your `.env` file in the `html/` directory:

```
OPENAI_API_KEY=sk-...your-key...
PORT=3000
RESEND_API_KEY=re_xxxxx...your-resend-key...
SENDER_EMAIL=noreply@yourdomain.com
```

**Important:** Replace `yourdomain.com` with:
- Your actual domain (if custom domain connected)
- Or use: `noreply@resend.dev` for testing

### Step 3: Install Resend Package
In your `html/` directory, run:

```bash
npm install resend
```

### Step 4: Update package.json
Your `package.json` should include:

```json
"dependencies": {
  "resend": "^3.0.0",
  ...other packages
}
```

---

## 🚀 Using Resend in Your App

### Email Functions Available

After integrating `resend-config.js`, you can use:

```javascript
// Send registration confirmation email
await sendRegistrationEmail(email, displayName)

// Send password reset email
await sendPasswordResetEmail(email, resetLink)

// Send order confirmation email
await sendOrderEmail(buyerEmail, sellerEmail, orderId, orderDetails)

// Send custom email
await sendEmail(to, subject, htmlContent)
```

### Example: Sending Email After Registration

```javascript
// In your registration handler
async function handleSignup(email, password, name) {
  try {
    const user = await registerUser(email, password, name);
    
    // Send welcome email
    await sendRegistrationEmail(email, name);
    
    console.log('✅ User registered and email sent');
  } catch (error) {
    console.error('❌ Signup failed:', error);
  }
}
```

---

## 📧 Email Templates

### 1. Registration Confirmation
```html
<h2>Welcome to FarmerHub, {{name}}!</h2>
<p>Your account has been created successfully.</p>
<a href="https://farmer-3a2d1.web.app">Go to FarmerHub</a>
```

### 2. Password Reset
```html
<h2>Reset Your Password</h2>
<p>Click the link below to reset your password:</p>
<a href="{{resetLink}}">Reset Password</a>
<p>This link expires in 1 hour.</p>
```

### 3. Order Confirmation
```html
<h2>Order Confirmed!</h2>
<p>Your order #{{orderId}} has been placed.</p>
<p><strong>Amount:</strong> ₹{{amount}}</p>
<p><strong>Expected Delivery:</strong> {{deliveryDate}}</p>
```

---

## 🔒 Security Best Practices

1. **Never commit `.env`** - Add to `.gitignore`
2. **Verify domain** - Configure SPF/DKIM records for custom domain
3. **Rate limiting** - Don't send more than 100 emails/min per Resend plan
4. **Error handling** - Always wrap email sends in try-catch

---

## 🧪 Testing

### Test Sending Email from Console
```javascript
// In browser console
fetch('/api/send-email', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    to: 'test@example.com',
    subject: 'Test Email',
    html: '<p>This is a test email</p>'
  })
}).then(r => r.json()).then(console.log)
```

### Test Endpoint
POST `/api/send-email`
```json
{
  "to": "recipient@example.com",
  "subject": "Test Subject",
  "html": "<h1>Test Content</h1>"
}
```

---

## 📊 Resend Features

✅ **Transactional Emails** - Order confirmations, password resets  
✅ **Scheduled Delivery** - Send emails at specific times  
✅ **Webhooks** - Track bounces, opens, clicks  
✅ **Templates** - Pre-built email templates  
✅ **Analytics** - Email performance tracking  
✅ **Free Tier** - 100 emails/day free  

---

## ❌ Troubleshooting

| Issue | Solution |
|-------|----------|
| `RESEND_API_KEY not set` | Check `.env` file exists and has key |
| `Invalid API Key` | Verify key from resend.com/api-keys |
| `401 Unauthorized` | API key is wrong or expired |
| `Sender domain not verified` | Set custom domain in Resend console |
| Emails not received | Check spam folder, verify recipient email |

---

## 📞 Resources

- **Resend Docs:** https://resend.com/docs
- **API Reference:** https://resend.com/docs/api-reference
- **Dashboard:** https://app.resend.com

---

## ✅ Checklist

- [ ] Create Resend account
- [ ] Get API key
- [ ] Configure .env with API key
- [ ] Install `npm install resend`
- [ ] Add resend-config.js to project
- [ ] Update server.js with email endpoints
- [ ] Test sending an email
- [ ] Add email to registration flow
- [ ] Add email to password reset flow
