# MLTracker - Quick Start Guide 🚀

## Prerequisites Check

Before starting, ensure you have:
- ✅ Node.js 16+ installed
- ✅ npm package manager
- ✅ A MercadoLibre account

## Step 1: Get MercadoLibre Credentials

1. Visit https://developers.mercadolibre.com.ar/
2. Sign in with your MercadoLibre account
3. Click "Crear aplicación" (Create application)
4. Fill in:
   - **Nombre**: MLTracker
   - **Descripción corta**: Personal purchase tracker
   - **URL de redireccionamiento**: `http://localhost:3000/auth/callback`
5. After creation, you'll get:
   - **App ID** (e.g., 1234567890123456)
   - **Secret Key** (keep this secret!)

## Step 2: Configure the Application

1. Open `.env` file in the project root
2. Replace the placeholder values:
   ```
   ML_APP_ID=1234567890123456
   ML_SECRET_KEY=your_actual_secret_key_here
   ML_CLIENT_ID=1234567890123456
   ML_CLIENT_SECRET=your_actual_secret_key_here
   ```

## Step 3: Start the Application

```bash
# Start in development mode with auto-reload
npm run dev

# OR start in production mode
npm start
```

## Step 4: Use the Application

1. Open your browser: http://localhost:3000
2. Click "Login with MercadoLibre"
3. Authorize the application when prompted
4. You'll be redirected to your dashboard with:
   - Active orders
   - Shipment tracking
   - Delivery estimates
   - Purchase history

## Features Available

### Dashboard
- View all your active purchases
- Filter by status (In Transit, Delivered, Pending)
- Auto-refresh every 30 seconds
- Quick access to tracking information

### Order Details
- Complete order information
- Shipment timeline
- Tracking number and carrier
- Estimated delivery date
- Delivery keyword (if applicable)

### Tracking
- Real-time shipment status
- Delivery progress percentage
- Complete tracking history
- Delivery address details

## Troubleshooting

### "Invalid App ID" Error
- Double-check your App ID in .env matches MercadoLibre
- Ensure no extra spaces in the .env file

### "Redirect URI mismatch" Error
- Verify the redirect URI in MercadoLibre app settings is exactly: `http://localhost:3000/auth/callback`
- Don't add trailing slashes

### Port 3000 Already in Use
```bash
# Kill the process using port 3000
lsof -ti:3000 | xargs kill

# Or change the port in .env
PORT=3001
```

### Database Errors
```bash
# Reset the database
rm -rf data/
npm start
```

## Development Tips

### View Logs
The app uses Morgan for logging. Check the console for:
- HTTP requests
- API calls to MercadoLibre
- Cache hits/misses
- Error details

### Force Refresh Data
- Click the refresh icon in the dashboard
- Or wait for auto-refresh (30 seconds)
- Clear cache: Use the browser dev tools

### Test Different Order States
The app handles all MercadoLibre order states:
- `confirmed` - Order confirmed
- `payment_required` - Awaiting payment
- `payment_in_process` - Processing payment
- `paid` - Payment received
- `cancelled` - Order cancelled

## Support

- Check [API Documentation](docs/API.md) for endpoint details
- Review [Architecture](docs/ARCHITECTURE.md) for system design
- See [Setup Guide](docs/SETUP.md) for detailed configuration

## Next Steps

1. **Customize the UI**: Edit views in `/views` folder
2. **Add notifications**: Implement push notifications for status changes
3. **Deploy to production**: Use services like Heroku, Railway, or Render
4. **Add more features**: Export data, analytics, multi-account support

---

**Remember**: Never share your Secret Key or commit the .env file to git!