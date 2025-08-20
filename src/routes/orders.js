const express = require('express');
const router = express.Router();
const MercadoLibreAPI = require('../services/mlApi');
const CacheService = require('../services/cache');
const { formatDate, getOrderStatus, calculateDaysUntilDelivery } = require('../utils/helpers');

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
 * GET /api/orders
 * Get all user orders with caching
 */
router.get('/', requireAuth, getTokens, async (req, res) => {
  try {
    const userId = req.session.userId;
    const { limit, offset, sort, force_refresh } = req.query;
    
    // Parse query parameters
    const options = {
      limit: parseInt(limit) || 50,
      offset: parseInt(offset) || 0,
      sort: sort || 'date_desc'
    };
    
    // Check cache first (unless force refresh is requested)
    if (!force_refresh) {
      const cachedOrders = cache.getUserCachedOrders(userId, 5); // 5 minutes cache
      if (cachedOrders.length > 0) {
        return res.json({
          success: true,
          data: cachedOrders.map(order => ({
            ...order,
            status_display: getOrderStatus(order.status),
            date_created_formatted: formatDate(order.date_created),
            estimated_delivery_formatted: order.shipping?.estimated_delivery_time?.date ? 
              formatDate(order.shipping.estimated_delivery_time.date) : null,
            days_until_delivery: order.shipping?.estimated_delivery_time?.date ? 
              calculateDaysUntilDelivery(order.shipping.estimated_delivery_time.date) : null
          })),
          cached: true,
          cache_time: cachedOrders[0]?._cached_at
        });
      }
    }
    
    // Fetch from API
    const ordersData = await mlApi.getUserOrders(req.tokens.access_token, userId, options);
    
    // Cache each order
    if (ordersData.results) {
      for (const order of ordersData.results) {
        cache.cacheOrder(order.id.toString(), userId, order);
      }
    }
    
    // Format response
    const formattedOrders = ordersData.results?.map(order => ({
      ...order,
      status_display: getOrderStatus(order.status),
      date_created_formatted: formatDate(order.date_created),
      estimated_delivery_formatted: order.shipping?.estimated_delivery_time?.date ? 
        formatDate(order.shipping.estimated_delivery_time.date) : null,
      days_until_delivery: order.shipping?.estimated_delivery_time?.date ? 
        calculateDaysUntilDelivery(order.shipping.estimated_delivery_time.date) : null
    })) || [];
    
    res.json({
      success: true,
      data: formattedOrders,
      pagination: {
        total: ordersData.paging?.total || 0,
        limit: ordersData.paging?.limit || options.limit,
        offset: ordersData.paging?.offset || options.offset
      },
      cached: false
    });
    
  } catch (error) {
    console.error('Error fetching orders:', error);
    
    // Return cached data if API fails
    const cachedOrders = cache.getUserCachedOrders(req.session.userId, 30); // 30 minutes fallback
    if (cachedOrders.length > 0) {
      return res.json({
        success: true,
        data: cachedOrders.map(order => ({
          ...order,
          status_display: getOrderStatus(order.status),
          date_created_formatted: formatDate(order.date_created)
        })),
        cached: true,
        warning: 'Using cached data due to API error'
      });
    }
    
    res.status(500).json({
      error: 'Failed to fetch orders',
      message: error.message
    });
  }
});

/**
 * GET /api/orders/:id
 * Get specific order details
 */
router.get('/:id', requireAuth, getTokens, async (req, res) => {
  try {
    const orderId = req.params.id;
    const { force_refresh } = req.query;
    
    // Check cache first
    if (!force_refresh) {
      const cachedOrder = cache.getCachedOrder(orderId, 5); // 5 minutes cache
      if (cachedOrder) {
        return res.json({
          success: true,
          data: {
            ...cachedOrder,
            status_display: getOrderStatus(cachedOrder.status),
            date_created_formatted: formatDate(cachedOrder.date_created),
            estimated_delivery_formatted: cachedOrder.shipping?.estimated_delivery_time?.date ? 
              formatDate(cachedOrder.shipping.estimated_delivery_time.date) : null,
            days_until_delivery: cachedOrder.shipping?.estimated_delivery_time?.date ? 
              calculateDaysUntilDelivery(cachedOrder.shipping.estimated_delivery_time.date) : null
          },
          cached: true,
          cache_time: cachedOrder._cached_at
        });
      }
    }
    
    // Fetch from API
    const orderData = await mlApi.getOrderDetails(req.tokens.access_token, orderId);
    
    // Cache the order
    cache.cacheOrder(orderId, req.session.userId, orderData);
    
    // Format response
    const formattedOrder = {
      ...orderData,
      status_display: getOrderStatus(orderData.status),
      date_created_formatted: formatDate(orderData.date_created),
      estimated_delivery_formatted: orderData.shipping?.estimated_delivery_time?.date ? 
        formatDate(orderData.shipping.estimated_delivery_time.date) : null,
      days_until_delivery: orderData.shipping?.estimated_delivery_time?.date ? 
        calculateDaysUntilDelivery(orderData.shipping.estimated_delivery_time.date) : null
    };
    
    res.json({
      success: true,
      data: formattedOrder,
      cached: false
    });
    
  } catch (error) {
    console.error('Error fetching order details:', error);
    
    // Try to return cached data
    const cachedOrder = cache.getCachedOrder(req.params.id, 30); // 30 minutes fallback
    if (cachedOrder) {
      return res.json({
        success: true,
        data: {
          ...cachedOrder,
          status_display: getOrderStatus(cachedOrder.status),
          date_created_formatted: formatDate(cachedOrder.date_created)
        },
        cached: true,
        warning: 'Using cached data due to API error'
      });
    }
    
    res.status(500).json({
      error: 'Failed to fetch order details',
      message: error.message
    });
  }
});

/**
 * DELETE /api/orders/cache
 * Clear orders cache for the current user
 */
router.delete('/cache', requireAuth, (req, res) => {
  try {
    const success = cache.clearUserCache(req.session.userId);
    
    if (success) {
      res.json({
        success: true,
        message: 'Cache cleared successfully'
      });
    } else {
      res.status(500).json({
        error: 'Failed to clear cache',
        message: 'An error occurred while clearing the cache'
      });
    }
  } catch (error) {
    console.error('Error clearing cache:', error);
    res.status(500).json({
      error: 'Failed to clear cache',
      message: error.message
    });
  }
});

/**
 * GET /api/orders/stats/summary
 * Get order statistics summary
 */
router.get('/stats/summary', requireAuth, getTokens, async (req, res) => {
  try {
    const userId = req.session.userId;
    
    // Try to get from cache first
    let orders = cache.getUserCachedOrders(userId, 5);
    
    // If no cached data, fetch from API
    if (orders.length === 0) {
      const ordersData = await mlApi.getUserOrders(req.tokens.access_token, userId, { limit: 200 });
      orders = ordersData.results || [];
      
      // Cache the orders
      for (const order of orders) {
        cache.cacheOrder(order.id.toString(), userId, order);
      }
    }
    
    // Calculate statistics
    const stats = {
      total_orders: orders.length,
      pending_orders: orders.filter(o => ['confirmed', 'payment_required', 'payment_in_process'].includes(o.status)).length,
      shipped_orders: orders.filter(o => ['shipped', 'handling', 'ready_to_ship'].includes(o.status)).length,
      delivered_orders: orders.filter(o => o.status === 'delivered').length,
      cancelled_orders: orders.filter(o => o.status === 'cancelled').length,
      total_amount: orders.reduce((sum, order) => sum + (order.total_amount || 0), 0),
      recent_orders: orders.filter(o => {
        const orderDate = new Date(o.date_created);
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        return orderDate >= thirtyDaysAgo;
      }).length
    };
    
    res.json({
      success: true,
      data: stats,
      last_updated: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error generating order stats:', error);
    res.status(500).json({
      error: 'Failed to generate statistics',
      message: error.message
    });
  }
});

module.exports = router;