/**
 * Authentication middleware to protect routes
 */
const requireAuth = (req, res, next) => {
  if (req.isAuthenticated && req.isAuthenticated()) {
    // User is authenticated, proceed to the next middleware
    return next();
  }
  
  // User is not authenticated
  if (req.xhr || req.headers.accept?.indexOf('json') > -1) {
    // If it's an AJAX request or expects JSON, return JSON response
    return res.status(401).json({
      error: 'Authentication required',
      message: 'Please log in to access this resource'
    });
  }
  
  // For regular requests, redirect to login page
  req.session.returnTo = req.originalUrl;
  res.redirect('/auth/login');
};

/**
 * Optional authentication middleware - doesn't redirect if not authenticated
 */
const optionalAuth = (req, res, next) => {
  // Just proceed - req.user will be available if authenticated, undefined if not
  next();
};

/**
 * Middleware to check if user is already authenticated
 * Redirects to dashboard if already logged in
 */
const redirectIfAuthenticated = (req, res, next) => {
  if (req.isAuthenticated && req.isAuthenticated()) {
    return res.redirect('/');
  }
  next();
};

/**
 * Middleware to add user information to all views
 */
const addUserToViews = (req, res, next) => {
  res.locals.user = req.user || null;
  res.locals.isAuthenticated = req.isAuthenticated ? req.isAuthenticated() : false;
  next();
};

/**
 * Error handler for authentication errors
 */
const handleAuthError = (err, req, res, next) => {
  if (err.name === 'AuthenticationError') {
    if (req.xhr || req.headers.accept?.indexOf('json') > -1) {
      return res.status(401).json({
        error: 'Authentication failed',
        message: err.message
      });
    }
    
    req.flash('error', 'Authentication failed. Please try again.');
    return res.redirect('/auth/login');
  }
  
  next(err);
};

module.exports = {
  requireAuth,
  optionalAuth,
  redirectIfAuthenticated,
  addUserToViews,
  handleAuthError
};