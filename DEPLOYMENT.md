# MLTracker - Deployment Instructions

## 🚀 Your app is deployed!

Your MLTracker application has been successfully deployed to Vercel:

**Production URL**: https://mltracker.vercel.app (or your custom domain)

## ⚠️ IMPORTANT: Configure Environment Variables

Before your app can work, you need to add your MercadoLibre credentials to Vercel:

### Option 1: Via Vercel Dashboard (Recommended)

1. Go to https://vercel.com/dashboard
2. Select your `mltracker` project
3. Go to **Settings** → **Environment Variables**
4. Add these variables for **Production**:

   | Variable Name | Value | Description |
   |--------------|-------|-------------|
   | `ML_APP_ID` | Your MercadoLibre App ID | Get from MercadoLibre Developers |
   | `ML_SECRET_KEY` | Your Secret Key | Keep this secret! |
   | `ML_REDIRECT_URI` | `https://YOUR-DOMAIN.vercel.app/auth/callback` | Update with your Vercel URL |
   | `SESSION_SECRET` | Generate a random string | Use: `openssl rand -base64 32` |

### Option 2: Via Vercel CLI

```bash
# Add each variable (you'll be prompted for values)
vercel env add ML_APP_ID production
vercel env add ML_SECRET_KEY production
vercel env add ML_REDIRECT_URI production
vercel env add SESSION_SECRET production

# Then redeploy
vercel --prod
```

## 📝 Update MercadoLibre App Settings

1. Go to https://developers.mercadolibre.com.ar/
2. Find your application
3. Update the **Redirect URI** to: `https://YOUR-DOMAIN.vercel.app/auth/callback`
   - Replace `YOUR-DOMAIN` with your actual Vercel domain
   - You can find your domain in the Vercel dashboard

## 🔄 Redeploy After Adding Variables

After adding environment variables, redeploy your application:

```bash
vercel --prod
```

Or trigger a redeployment from the Vercel dashboard.

## 🎯 Custom Domain (Optional)

To use a custom domain:

1. Go to your project settings in Vercel
2. Navigate to **Domains**
3. Add your custom domain
4. Update your MercadoLibre redirect URI to use the custom domain

## 🧪 Test Your Deployment

1. Visit your deployed URL
2. Click "Login with MercadoLibre"
3. Authorize the application
4. You should see your dashboard with orders

## 🐛 Troubleshooting

### "Invalid App ID" Error
- Verify your `ML_APP_ID` environment variable is set correctly
- Check there are no extra spaces

### "Redirect URI mismatch" Error  
- Ensure the redirect URI in Vercel matches exactly with MercadoLibre settings
- Use HTTPS, not HTTP
- Include the full path: `/auth/callback`

### "Session Secret Required" Error
- Add the `SESSION_SECRET` environment variable
- Generate a secure random string

### Application Crashes
- Check the Vercel function logs: `vercel logs`
- Verify all required environment variables are set

## 📊 Monitoring

- View logs: `vercel logs`
- Check function execution: Vercel Dashboard → Functions tab
- Monitor errors: Vercel Dashboard → Monitoring

## 🔒 Security Notes

- Never commit `.env` files
- Keep `ML_SECRET_KEY` secure
- Rotate `SESSION_SECRET` periodically
- Enable 2FA on your Vercel account

## 🚀 Next Steps

1. Configure environment variables ✅
2. Update MercadoLibre redirect URI ✅
3. Test the login flow ✅
4. Start tracking your purchases! 🎉

---

**Deployment Details**:
- Platform: Vercel
- Region: Automatic (Edge Network)
- Framework: Node.js + Express
- Cache: In-memory (per-instance)