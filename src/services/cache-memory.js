// In-memory cache service for Vercel deployment
// Note: This cache is per-instance and will reset on each deployment

class InMemoryCache {
  constructor() {
    this.cache = new Map();
    this.tokens = new Map();
    
    // Clean expired cache every 5 minutes
    setInterval(() => this.cleanExpiredCache(), 5 * 60 * 1000);
  }

  // Token management
  saveTokens(userId, tokens) {
    this.tokens.set(userId, {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      expires_at: Date.now() + (tokens.expires_in * 1000),
      saved_at: Date.now()
    });
  }

  getTokens(userId) {
    const tokens = this.tokens.get(userId);
    if (!tokens) return null;
    
    return {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      expires_in: Math.floor((tokens.expires_at - Date.now()) / 1000),
      needs_refresh: tokens.expires_at - Date.now() < 30 * 60 * 1000 // Less than 30 minutes
    };
  }

  deleteTokens(userId) {
    this.tokens.delete(userId);
  }

  // Order caching
  cacheOrder(orderId, userId, data) {
    const key = `order:${orderId}`;
    this.cache.set(key, {
      data: JSON.stringify(data),
      user_id: userId,
      cached_at: Date.now(),
      expires_at: Date.now() + (5 * 60 * 1000) // 5 minutes
    });
  }

  getCachedOrder(orderId) {
    const key = `order:${orderId}`;
    const cached = this.cache.get(key);
    
    if (!cached) return null;
    if (cached.expires_at < Date.now()) {
      this.cache.delete(key);
      return null;
    }
    
    return JSON.parse(cached.data);
  }

  cacheUserOrders(userId, data) {
    const key = `user_orders:${userId}`;
    this.cache.set(key, {
      data: JSON.stringify(data),
      cached_at: Date.now(),
      expires_at: Date.now() + (5 * 60 * 1000) // 5 minutes
    });
  }

  getCachedUserOrders(userId) {
    const key = `user_orders:${userId}`;
    const cached = this.cache.get(key);
    
    if (!cached) return null;
    if (cached.expires_at < Date.now()) {
      this.cache.delete(key);
      return null;
    }
    
    return JSON.parse(cached.data);
  }

  // Shipment caching
  cacheShipment(shipmentId, data) {
    const key = `shipment:${shipmentId}`;
    this.cache.set(key, {
      data: JSON.stringify(data),
      cached_at: Date.now(),
      expires_at: Date.now() + (5 * 60 * 1000) // 5 minutes
    });
  }

  getCachedShipment(shipmentId) {
    const key = `shipment:${shipmentId}`;
    const cached = this.cache.get(key);
    
    if (!cached) return null;
    if (cached.expires_at < Date.now()) {
      this.cache.delete(key);
      return null;
    }
    
    return JSON.parse(cached.data);
  }

  cacheShipmentHistory(shipmentId, data) {
    const key = `shipment_history:${shipmentId}`;
    this.cache.set(key, {
      data: JSON.stringify(data),
      cached_at: Date.now(),
      expires_at: Date.now() + (2 * 60 * 1000) // 2 minutes for history
    });
  }

  getCachedShipmentHistory(shipmentId) {
    const key = `shipment_history:${shipmentId}`;
    const cached = this.cache.get(key);
    
    if (!cached) return null;
    if (cached.expires_at < Date.now()) {
      this.cache.delete(key);
      return null;
    }
    
    return JSON.parse(cached.data);
  }

  // Cache management
  clearUserCache(userId) {
    // Clear user-specific cached data
    const keysToDelete = [];
    
    for (const [key, value] of this.cache.entries()) {
      if (key.startsWith(`user_orders:${userId}`) || 
          (value.user_id && value.user_id === userId)) {
        keysToDelete.push(key);
      }
    }
    
    keysToDelete.forEach(key => this.cache.delete(key));
  }

  clearExpiredCache() {
    const now = Date.now();
    const keysToDelete = [];
    
    for (const [key, value] of this.cache.entries()) {
      if (value.expires_at && value.expires_at < now) {
        keysToDelete.push(key);
      }
    }
    
    keysToDelete.forEach(key => this.cache.delete(key));
  }

  cleanExpiredCache() {
    this.clearExpiredCache();
  }

  // Stats
  getCacheStats() {
    return {
      total_entries: this.cache.size,
      token_entries: this.tokens.size,
      memory_usage: 'N/A (in-memory cache)'
    };
  }

  // Initialize (no-op for in-memory)
  initialize() {
    console.log('Using in-memory cache (Vercel deployment mode)');
  }

  // Close (no-op for in-memory)
  close() {
    // Nothing to close for in-memory cache
  }
}

// Export singleton instance
module.exports = new InMemoryCache();