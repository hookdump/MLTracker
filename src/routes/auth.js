const express = require('express');
const passport = require('../utils/passport');
const { redirectIfAuthenticated } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /auth/login
 * Initiate OAuth flow with MercadoLibre
 */
router.get('/login', redirectIfAuthenticated, (req, res, next) => {
  // Store the return URL in session
  if (req.query.returnTo) {
    req.session.returnTo = req.query.returnTo;
  }
  
  // Redirect to MercadoLibre OAuth authorization
  passport.authenticate('mercadolibre', {
    scope: 'read write offline_access'
  })(req, res, next);
});

/**
 * GET /auth/callback
 * Handle OAuth callback from MercadoLibre
 */
router.get('/callback', (req, res, next) => {
  passport.authenticate('mercadolibre', (err, user, info) => {
    if (err) {
      console.error('Authentication error:', err);
      return res.redirect('/auth/error?message=authentication_failed');
    }
    
    if (!user) {
      console.error('Authentication failed:', info);
      return res.redirect('/auth/error?message=authentication_denied');
    }
    
    // Log the user in
    req.logIn(user, (loginErr) => {
      if (loginErr) {
        console.error('Login error:', loginErr);
        return res.redirect('/auth/error?message=login_failed');
      }
      
      // Successful authentication
      const returnTo = req.session.returnTo || '/';
      delete req.session.returnTo;
      
      console.log(`User ${user.username} (${user.id}) logged in successfully`);
      res.redirect(returnTo);
    });
  })(req, res, next);
});

/**
 * GET /auth/logout
 * Clear user session and redirect to home
 */
router.get('/logout', (req, res, next) => {
  const username = req.user ? req.user.username : 'Unknown';
  
  req.logout((err) => {
    if (err) {
      console.error('Logout error:', err);
      return next(err);
    }
    
    // Clear session data
    req.session.destroy((sessionErr) => {
      if (sessionErr) {
        console.error('Session destruction error:', sessionErr);
      }
      
      console.log(`User ${username} logged out successfully`);
      res.clearCookie('connect.sid');
      res.redirect('/?message=logged_out');
    });
  });
});

/**
 * GET /auth/error
 * Display authentication error page
 */
router.get('/error', (req, res) => {
  const errorMessages = {
    authentication_failed: 'Authentication with MercadoLibre failed. Please try again.',
    authentication_denied: 'Access was denied. Please authorize the application to continue.',
    login_failed: 'Login failed due to a technical error. Please try again.',
    session_expired: 'Your session has expired. Please log in again.'
  };
  
  const message = errorMessages[req.query.message] || 'An authentication error occurred.';
  
  res.render('pages/auth-error', {
    title: 'Authentication Error',
    error: message,
    layout: 'layouts/main'
  });
});

/**
 * GET /auth/status
 * API endpoint to check authentication status
 */
router.get('/status', (req, res) => {
  if (req.isAuthenticated && req.isAuthenticated()) {
    res.json({
      authenticated: true,
      user: {
        id: req.user.id,
        username: req.user.username,
        email: req.user.email,
        firstName: req.user.firstName,
        lastName: req.user.lastName,
        country: req.user.country
      }
    });
  } else {
    res.json({
      authenticated: false,
      user: null
    });
  }
});

module.exports = router;