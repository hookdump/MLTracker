const express = require('express');
const router = express.Router();
const MercadoLibreAPI = require('../services/mlApi');
const CacheService = require('../services/cache');
const { formatDate, calculateDaysUntilDelivery, extractTrackingInfo } = require('../utils/helpers');

// Initialize services
const mlApi = new MercadoLibreAPI();
const cache = new CacheService();

/**
 * Middleware to check authentication
 */
const requireAuth = (req, res, next) => {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({
      error: 'Authentication required',
      message: 'Please log in to access this resource'
    });
  }
  next();
};

/**
 * Middleware to get and validate user tokens
 */
const getTokens = async (req, res, next) => {
  try {
    const userId = req.session.userId;
    let tokens = cache.getTokens(userId);
    
    if (!tokens) {
      return res.status(401).json({
        error: 'No valid tokens found',
        message: 'Please re-authenticate with MercadoLibre'
      });
    }
    
    // Check if token needs refresh
    if (MercadoLibreAPI.needsRefresh(tokens.expires_at)) {
      if (!tokens.refresh_token) {
        return res.status(401).json({
          error: 'Token expired',
          message: 'Please re-authenticate with MercadoLibre'
        });
      }
      
      try {
        // Refresh the token
        const newTokens = await mlApi.refreshToken(
          tokens.refresh_token,
          process.env.ML_CLIENT_ID,
          process.env.ML_CLIENT_SECRET
        );
        
        // Save new tokens
        cache.saveTokens(userId, newTokens);
        tokens = cache.getTokens(userId);
      } catch (error) {
        console.error('Token refresh failed:', error);
        return res.status(401).json({
          error: 'Token refresh failed',
          message: 'Please re-authenticate with MercadoLibre'
        });
      }
    }
    
    req.tokens = tokens;
    next();
  } catch (error) {
    console.error('Error getting tokens:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to validate authentication'
    });
  }
};

/**
 * GET /api/shipments/:id
 * Get shipment tracking details
 */
router.get('/:id', requireAuth, getTokens, async (req, res) => {
  try {
    const shipmentId = req.params.id;
    const { force_refresh } = req.query;
    
    // Check cache first
    if (!force_refresh) {
      const cachedShipment = cache.getCachedShipment(shipmentId, 5); // 5 minutes cache
      if (cachedShipment) {
        const trackingInfo = extractTrackingInfo(cachedShipment);
        
        return res.json({
          success: true,
          data: {
            ...cachedShipment,
            ...trackingInfo,
            estimated_delivery_formatted: cachedShipment.estimated_delivery_time?.date ? 
              formatDate(cachedShipment.estimated_delivery_time.date) : null,
            days_until_delivery: cachedShipment.estimated_delivery_time?.date ? 
              calculateDaysUntilDelivery(cachedShipment.estimated_delivery_time.date) : null,
            last_updated_formatted: cachedShipment.last_updated ? 
              formatDate(cachedShipment.last_updated) : null
          },
          cached: true,
          cache_time: cachedShipment._cached_at
        });
      }
    }
    
    // Fetch from API
    const shipmentData = await mlApi.getShipmentDetails(req.tokens.access_token, shipmentId);
    
    // Cache the shipment
    cache.cacheShipment(shipmentId, shipmentData.order_id, shipmentData);
    
    // Extract tracking information
    const trackingInfo = extractTrackingInfo(shipmentData);
    
    // Format response
    const formattedShipment = {
      ...shipmentData,
      ...trackingInfo,
      estimated_delivery_formatted: shipmentData.estimated_delivery_time?.date ? 
        formatDate(shipmentData.estimated_delivery_time.date) : null,
      days_until_delivery: shipmentData.estimated_delivery_time?.date ? 
        calculateDaysUntilDelivery(shipmentData.estimated_delivery_time.date) : null,
      last_updated_formatted: shipmentData.last_updated ? 
        formatDate(shipmentData.last_updated) : null
    };
    
    res.json({
      success: true,
      data: formattedShipment,
      cached: false
    });
    
  } catch (error) {
    console.error('Error fetching shipment details:', error);
    
    // Try to return cached data
    const cachedShipment = cache.getCachedShipment(req.params.id, 30); // 30 minutes fallback
    if (cachedShipment) {
      const trackingInfo = extractTrackingInfo(cachedShipment);
      
      return res.json({
        success: true,
        data: {
          ...cachedShipment,
          ...trackingInfo,
          estimated_delivery_formatted: cachedShipment.estimated_delivery_time?.date ? 
            formatDate(cachedShipment.estimated_delivery_time.date) : null,
          days_until_delivery: cachedShipment.estimated_delivery_time?.date ? 
            calculateDaysUntilDelivery(cachedShipment.estimated_delivery_time.date) : null
        },
        cached: true,
        warning: 'Using cached data due to API error'
      });
    }
    
    res.status(500).json({
      error: 'Failed to fetch shipment details',
      message: error.message
    });
  }
});

/**
 * GET /api/shipments/:id/history
 * Get shipment tracking history
 */
router.get('/:id/history', requireAuth, getTokens, async (req, res) => {
  try {
    const shipmentId = req.params.id;
    const { force_refresh } = req.query;
    
    // For history, we'll cache with a shorter TTL since tracking updates frequently
    const cacheKey = `${shipmentId}_history`;
    
    // Check cache first
    if (!force_refresh) {
      const cachedHistory = cache.getCachedShipment(cacheKey, 2); // 2 minutes cache for history
      if (cachedHistory) {
        return res.json({
          success: true,
          data: {
            ...cachedHistory,
            events: cachedHistory.tracking?.events?.map(event => ({
              ...event,
              date_formatted: event.date ? formatDate(event.date) : null
            })) || []
          },
          cached: true,
          cache_time: cachedHistory._cached_at
        });
      }
    }
    
    // Fetch from API
    const historyData = await mlApi.getShipmentHistory(req.tokens.access_token, shipmentId);
    
    // Cache the history
    cache.cacheShipment(cacheKey, shipmentId, historyData);
    
    // Format response
    const formattedHistory = {
      ...historyData,
      events: historyData.tracking?.events?.map(event => ({
        ...event,
        date_formatted: event.date ? formatDate(event.date) : null
      })) || []
    };
    
    res.json({
      success: true,
      data: formattedHistory,
      cached: false
    });
    
  } catch (error) {
    console.error('Error fetching shipment history:', error);
    
    // Try to return cached data
    const cacheKey = `${req.params.id}_history`;
    const cachedHistory = cache.getCachedShipment(cacheKey, 15); // 15 minutes fallback
    if (cachedHistory) {
      return res.json({
        success: true,
        data: {
          ...cachedHistory,
          events: cachedHistory.tracking?.events?.map(event => ({
            ...event,
            date_formatted: event.date ? formatDate(event.date) : null
          })) || []
        },
        cached: true,
        warning: 'Using cached data due to API error'
      });
    }
    
    res.status(500).json({
      error: 'Failed to fetch shipment history',
      message: error.message
    });
  }
});

/**
 * GET /api/shipments/:id/status
 * Get simplified shipment status
 */
router.get('/:id/status', requireAuth, getTokens, async (req, res) => {
  try {
    const shipmentId = req.params.id;
    
    // Check cache first
    const cachedShipment = cache.getCachedShipment(shipmentId, 3); // 3 minutes cache for status
    let shipmentData;
    
    if (cachedShipment) {
      shipmentData = cachedShipment;
    } else {
      // Fetch from API
      shipmentData = await mlApi.getShipmentDetails(req.tokens.access_token, shipmentId);
      cache.cacheShipment(shipmentId, shipmentData.order_id, shipmentData);
    }
    
    // Extract key status information
    const trackingInfo = extractTrackingInfo(shipmentData);
    const status = {
      shipment_id: shipmentId,
      status: shipmentData.status,
      status_display: trackingInfo.status_display,
      tracking_number: trackingInfo.tracking_number,
      carrier: trackingInfo.carrier,
      estimated_delivery: shipmentData.estimated_delivery_time?.date || null,
      estimated_delivery_formatted: shipmentData.estimated_delivery_time?.date ? 
        formatDate(shipmentData.estimated_delivery_time.date) : null,
      days_until_delivery: shipmentData.estimated_delivery_time?.date ? 
        calculateDaysUntilDelivery(shipmentData.estimated_delivery_time.date) : null,
      last_event: shipmentData.tracking?.events?.[0] || null,
      progress_percentage: trackingInfo.progress_percentage || 0,
      is_delivered: shipmentData.status === 'delivered',
      is_in_transit: ['shipped', 'in_transit', 'out_for_delivery'].includes(shipmentData.status)
    };
    
    // Format last event if exists
    if (status.last_event) {
      status.last_event.date_formatted = status.last_event.date ? 
        formatDate(status.last_event.date) : null;
    }
    
    res.json({
      success: true,
      data: status,
      cached: Boolean(cachedShipment)
    });
    
  } catch (error) {
    console.error('Error fetching shipment status:', error);
    res.status(500).json({
      error: 'Failed to fetch shipment status',
      message: error.message
    });
  }
});

/**
 * GET /api/shipments/order/:orderId
 * Get all shipments for a specific order
 */
router.get('/order/:orderId', requireAuth, getTokens, async (req, res) => {
  try {
    const orderId = req.params.orderId;
    
    // First, get the order details to find shipment IDs
    const orderData = await mlApi.getOrderDetails(req.tokens.access_token, orderId);
    
    if (!orderData.shipping?.shipment_ids || orderData.shipping.shipment_ids.length === 0) {
      return res.json({
        success: true,
        data: [],
        message: 'No shipments found for this order'
      });
    }
    
    // Fetch details for each shipment
    const shipments = [];
    for (const shipmentId of orderData.shipping.shipment_ids) {
      try {
        // Check cache first
        let shipmentData = cache.getCachedShipment(shipmentId.toString(), 5);
        
        if (!shipmentData) {
          shipmentData = await mlApi.getShipmentDetails(req.tokens.access_token, shipmentId);
          cache.cacheShipment(shipmentId.toString(), orderId, shipmentData);
        }
        
        const trackingInfo = extractTrackingInfo(shipmentData);
        
        shipments.push({
          ...shipmentData,
          ...trackingInfo,
          estimated_delivery_formatted: shipmentData.estimated_delivery_time?.date ? 
            formatDate(shipmentData.estimated_delivery_time.date) : null,
          days_until_delivery: shipmentData.estimated_delivery_time?.date ? 
            calculateDaysUntilDelivery(shipmentData.estimated_delivery_time.date) : null
        });
      } catch (shipmentError) {
        console.error(`Error fetching shipment ${shipmentId}:`, shipmentError);
        // Continue with other shipments even if one fails
      }
    }
    
    res.json({
      success: true,
      data: shipments,
      order_id: orderId
    });
    
  } catch (error) {
    console.error('Error fetching order shipments:', error);
    res.status(500).json({
      error: 'Failed to fetch order shipments',
      message: error.message
    });
  }
});

/**
 * POST /api/shipments/:id/refresh
 * Force refresh shipment data from API
 */
router.post('/:id/refresh', requireAuth, getTokens, async (req, res) => {
  try {
    const shipmentId = req.params.id;
    
    // Fetch fresh data from API
    const shipmentData = await mlApi.getShipmentDetails(req.tokens.access_token, shipmentId);
    
    // Update cache
    cache.cacheShipment(shipmentId, shipmentData.order_id, shipmentData);
    
    // Extract tracking information
    const trackingInfo = extractTrackingInfo(shipmentData);
    
    // Format response
    const formattedShipment = {
      ...shipmentData,
      ...trackingInfo,
      estimated_delivery_formatted: shipmentData.estimated_delivery_time?.date ? 
        formatDate(shipmentData.estimated_delivery_time.date) : null,
      days_until_delivery: shipmentData.estimated_delivery_time?.date ? 
        calculateDaysUntilDelivery(shipmentData.estimated_delivery_time.date) : null
    };
    
    res.json({
      success: true,
      data: formattedShipment,
      message: 'Shipment data refreshed successfully'
    });
    
  } catch (error) {
    console.error('Error refreshing shipment data:', error);
    res.status(500).json({
      error: 'Failed to refresh shipment data',
      message: error.message
    });
  }
});

module.exports = router;