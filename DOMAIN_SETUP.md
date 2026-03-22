# Domain Connection Guide for farmer-3a2d1

## Option 1: Use Firebase Default Domain (Easiest)

Your app is already available at:
```
https://farmer-3a2d1.web.app
```

No additional setup needed! Your app is live on this domain.

---

## Option 2: Connect a Custom Domain

If you own a custom domain (e.g., farmerhub.com), follow these steps:

### Step 1: Go to Firebase Console
1. Visit https://console.firebase.google.com
2. Select project **farmer-3a2d1**
3. Click **Hosting** on the left sidebar
4. Click **Add custom domain**

### Step 2: Enter Your Domain
- Type your custom domain (e.g., `farmerhub.com`)
- Click **Continue**

### Step 3: Verify Domain Ownership
Firebase will show you verification options:
- **A record**: Add DNS record to your domain registrar
- **CNAME record**: Redirect subdomain to Firebase

Copy the DNS records shown and add them to your domain provider (GoDaddy, Namecheap, Route53, etc.)

### Step 4: Deploy Your App
```bash
cd html
npm install -g firebase-tools
firebase login
firebase init hosting
firebase deploy
```

### Step 5: SSL Certificate
Firebase automatically provisions an SSL certificate (usually within 24 hours).

---

## Current Project Status

✅ **Project ID:** farmer-3a2d1
✅ **Default Domain:** https://farmer-3a2d1.web.app
✅ **Configuration:** Complete (firebase-config.js ready)
✅ **Database:** Firestore (requires security rules to be published)

---

## Next Steps

1. **Test the app** at: https://farmer-3a2d1.web.app
2. **Publish Firestore rules** (see firebaseSecurityRules.txt)
3. (Optional) **Connect custom domain** using steps above

---

## Troubleshooting

If getting 404 errors:
- Ensure `package.json` exists in html/ folder
- Run `firebase deploy --only hosting:farmer-3a2d1`
- Check Firebase console → Hosting → Deployments

If domain is not connecting:
- Wait up to 24-48 hours for DNS propagation
- Verify DNS records in your domain registrar
- Check Firebase Hosting console for any error messages
