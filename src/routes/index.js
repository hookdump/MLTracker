const express = require('express');
const { requireAuth, optionalAuth } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /
 * Home page - Dashboard if authenticated, landing page if not
 */
router.get('/', optionalAuth, (req, res) => {
  if (req.isAuthenticated && req.isAuthenticated()) {
    // User is authenticated, render dashboard
    res.render('pages/dashboard', {
      title: 'Dashboard - MLTracker',
      user: req.user,
      layout: 'layouts/main'
    });
  } else {
    // User is not authenticated, render landing/login page
    const message = req.query.message;
    let alertMessage = null;
    
    if (message === 'logged_out') {
      alertMessage = 'You have been successfully logged out.';
    }
    
    res.render('pages/landing', {
      title: 'MLTracker - Track your MercadoLibre orders',
      alertMessage: alertMessage,
      layout: 'layouts/main'
    });
  }
});

/**
 * GET /dashboard
 * Main dashboard page (requires authentication)
 */
router.get('/dashboard', requireAuth, (req, res) => {
  res.render('pages/dashboard', {
    title: 'Dashboard - MLTracker',
    user: req.user,
    layout: 'layouts/main'
  });
});

/**
 * GET /orders
 * Orders page (requires authentication)
 */
router.get('/orders', requireAuth, (req, res) => {
  res.render('pages/orders', {
    title: 'My Orders - MLTracker',
    user: req.user,
    layout: 'layouts/main'
  });
});

/**
 * GET /profile
 * User profile page (requires authentication)
 */
router.get('/profile', requireAuth, (req, res) => {
  res.render('pages/profile', {
    title: 'Profile - MLTracker',
    user: req.user,
    layout: 'layouts/main'
  });
});

/**
 * GET /about
 * About page (public)
 */
router.get('/about', (req, res) => {
  res.render('pages/about', {
    title: 'About - MLTracker',
    layout: 'layouts/main'
  });
});

/**
 * GET /privacy
 * Privacy policy page (public)
 */
router.get('/privacy', (req, res) => {
  res.render('pages/privacy', {
    title: 'Privacy Policy - MLTracker',
    layout: 'layouts/main'
  });
});

/**
 * GET /terms
 * Terms of service page (public)
 */
router.get('/terms', (req, res) => {
  res.render('pages/terms', {
    title: 'Terms of Service - MLTracker',
    layout: 'layouts/main'
  });
});

/**
 * Handle 404 errors
 */
router.use('*', (req, res) => {
  res.status(404).render('pages/404', {
    title: 'Page Not Found - MLTracker',
    layout: 'layouts/main',
    url: req.originalUrl
  });
});

module.exports = router;