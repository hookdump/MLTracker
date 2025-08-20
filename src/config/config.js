require('dotenv').config();

// Validate required environment variables
const requiredEnvVars = [
  'ML_APP_ID',
  'ML_SECRET_KEY',
  'SESSION_SECRET'
];

const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);

if (missingVars.length > 0) {
  console.error('Missing required environment variables:', missingVars.join(', '));
  console.error('Please create a .env file with the required variables');
  process.exit(1);
}

const config = {
  // Server configuration
  port: process.env.PORT || 3000,
  environment: process.env.NODE_ENV || 'development',
  
  // Database configuration
  database: {
    path: process.env.DB_PATH || './data/mltracker.db'
  },
  
  // Session configuration
  session: {
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === 'production',
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
  },
  
  // MercadoLibre OAuth configuration
  mercadolibre: {
    clientId: process.env.ML_APP_ID,
    clientSecret: process.env.ML_SECRET_KEY,
    redirectUri: process.env.ML_REDIRECT_URI || 'http://localhost:3000/auth/callback',
    authorizationURL: 'https://auth.mercadolibre.com.ar/authorization',
    tokenURL: 'https://api.mercadolibre.com/oauth/token',
    userProfileURL: 'https://api.mercadolibre.com/users/me',
    scope: 'read write offline_access'
  },
  
  // Rate limiting configuration
  rateLimit: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP, please try again later.'
  },
  
  // Security configuration
  security: {
    helmet: {
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net"],
          scriptSrc: ["'self'", "https://cdn.jsdelivr.net"],
          imgSrc: ["'self'", "data:", "https:"],
          connectSrc: ["'self'"],
          fontSrc: ["'self'", "https://fonts.gstatic.com"],
          objectSrc: ["'none'"],
          mediaSrc: ["'self'"],
          frameSrc: ["'none'"]
        }
      }
    }
  }
};

module.exports = config;