const express = require('express');
const path = require('path');
const session = require('express-session');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

// Import configuration and utilities
const config = require('./config/config');
const passport = require('./utils/passport');
const { addUserToViews, handleAuthError } = require('./middleware/auth');

// Import routes
const authRoutes = require('./routes/auth');
const indexRoutes = require('./routes/index');

// Create Express application
const app = express();

// Trust proxy if behind reverse proxy (for rate limiting and security headers)
if (config.environment === 'production') {
  app.set('trust proxy', 1);
}

// Security middleware
app.use(helmet(config.security.helmet));

// Request logging
if (config.environment === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Rate limiting
const limiter = rateLimit(config.rateLimit);
app.use(limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static files
app.use(express.static(path.join(__dirname, '../public')));

// View engine setup
app.set('views', path.join(__dirname, '../views'));
app.set('view engine', 'ejs');

// Session configuration
app.use(session(config.session));

// Passport middleware
app.use(passport.initialize());
app.use(passport.session());

// Add user information to all views
app.use(addUserToViews);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    environment: config.environment,
    version: process.env.npm_package_version || '1.0.0'
  });
});

// Mount routes
app.use('/auth', authRoutes);
app.use('/', indexRoutes);

// API routes (to be implemented)
// app.use('/api', require('./routes/api'));

// Authentication error handler
app.use(handleAuthError);

// Global error handler
app.use((err, req, res, next) => {
  // Log the error
  console.error('Application error:', err);
  
  // Don't expose error details in production
  const isDevelopment = config.environment === 'development';
  
  if (req.xhr || req.headers.accept?.indexOf('json') > -1) {
    // JSON error response for AJAX requests
    res.status(err.status || 500).json({
      error: 'Internal Server Error',
      message: isDevelopment ? err.message : 'Something went wrong',
      ...(isDevelopment && { stack: err.stack })
    });
  } else {
    // HTML error page
    res.status(err.status || 500).render('pages/error', {
      title: 'Error - MLTracker',
      error: {
        status: err.status || 500,
        message: isDevelopment ? err.message : 'Something went wrong',
        stack: isDevelopment ? err.stack : null
      },
      layout: 'layouts/main'
    });
  }
});

// Handle uncaught exceptions and unhandled promise rejections
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  process.exit(0);
});

// For Vercel deployment
if (process.env.VERCEL) {
  // Export app for Vercel serverless
  module.exports = app;
} else {
  // Start server for local development
  const PORT = config.port;
  const server = app.listen(PORT, () => {
    console.log(`
🚀 MLTracker Server Started
📍 Environment: ${config.environment}
🌐 Port: ${PORT}
🔗 URL: http://localhost:${PORT}
⏰ Started at: ${new Date().toLocaleString()}
  `);
  
  if (config.environment === 'development') {
    console.log(`
📋 Available routes:
   GET  /                 - Home/Dashboard
   GET  /auth/login       - Start OAuth flow
   GET  /auth/callback    - OAuth callback
   GET  /auth/logout      - Logout
   GET  /auth/status      - Auth status API
   GET  /health           - Health check
    `);
  }
});
}

// Export app for testing
module.exports = app;