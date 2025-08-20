# MLTracker - Setup Guide

## Prerequisites

- Node.js 16+ installed
- npm or yarn
- MercadoLibre developer account

## Step 1: Register MercadoLibre App

1. Go to https://developers.mercadolibre.com.ar/
2. Sign in with your MercadoLibre account
3. Create a new application:
   - Name: MLTracker (or your preferred name)
   - Short description: Personal purchase tracker
   - Redirect URI: `http://localhost:3000/auth/callback`
   - Topics: Select relevant permissions for orders and shipments
4. Save your `App ID` and `Secret Key`

## Step 2: Configure Environment

1. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` with your credentials:
   ```
   ML_APP_ID=your_app_id_here
   ML_SECRET_KEY=your_secret_key_here
   ML_REDIRECT_URI=http://localhost:3000/auth/callback
   SESSION_SECRET=generate_random_string_here
   ```

3. Generate a secure session secret:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

## Step 3: Install Dependencies

```bash
npm install
```

## Step 4: Run the Application

### Development mode (with auto-reload):
```bash
npm run dev
```

### Production mode:
```bash
npm start
```

## Step 5: Access the Application

1. Open http://localhost:3000
2. Click "Login with MercadoLibre"
3. Authorize the application
4. Start tracking your purchases!

## Troubleshooting

### OAuth Error
- Verify redirect URI matches exactly in both .env and MercadoLibre app settings
- Check App ID and Secret Key are correct

### Database Error
- Ensure write permissions in project directory
- Delete `data/` folder and restart to recreate database

### Port Already in Use
- Change PORT in .env file
- Or kill process using port 3000: `lsof -ti:3000 | xargs kill`

## Production Deployment

For production deployment:

1. Set `NODE_ENV=production` in .env
2. Use HTTPS (required by MercadoLibre OAuth)
3. Update redirect URI to your production domain
4. Use a process manager like PM2
5. Set up proper logging and monitoring

## Security Notes

- Never commit .env file
- Rotate session secrets regularly
- Use HTTPS in production
- Keep dependencies updated
- Enable rate limiting (already configured)