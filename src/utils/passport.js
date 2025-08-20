const passport = require('passport');
const OAuth2Strategy = require('passport-oauth2');
const axios = require('axios');
const config = require('../config/config');

// Configure OAuth2 strategy for MercadoLibre
passport.use('mercadolibre', new OAuth2Strategy({
  authorizationURL: config.mercadolibre.authorizationURL,
  tokenURL: config.mercadolibre.tokenURL,
  clientID: config.mercadolibre.clientId,
  clientSecret: config.mercadolibre.clientSecret,
  callbackURL: config.mercadolibre.redirectUri,
  scope: config.mercadolibre.scope
}, async (accessToken, refreshToken, profile, done) => {
  try {
    // Fetch user profile from MercadoLibre API
    const response = await axios.get(config.mercadolibre.userProfileURL, {
      headers: {
        'Authorization': `Bearer ${accessToken}`
      }
    });
    
    const userProfile = response.data;
    
    // Create user object with MercadoLibre profile data
    const user = {
      id: userProfile.id,
      username: userProfile.nickname,
      email: userProfile.email,
      firstName: userProfile.first_name,
      lastName: userProfile.last_name,
      country: userProfile.country_id,
      siteId: userProfile.site_id,
      permalink: userProfile.permalink,
      points: userProfile.points,
      accessToken: accessToken,
      refreshToken: refreshToken,
      profile: userProfile
    };
    
    return done(null, user);
  } catch (error) {
    console.error('Error fetching user profile:', error.message);
    return done(error, null);
  }
}));

// Serialize user for session storage
passport.serializeUser((user, done) => {
  // Store only essential user information in session
  const sessionUser = {
    id: user.id,
    username: user.username,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    country: user.country,
    siteId: user.siteId,
    accessToken: user.accessToken,
    refreshToken: user.refreshToken
  };
  
  done(null, sessionUser);
});

// Deserialize user from session storage
passport.deserializeUser((sessionUser, done) => {
  // In a production app, you might want to validate the token here
  // or refresh it if it's expired
  done(null, sessionUser);
});

module.exports = passport;