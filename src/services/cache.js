// Use in-memory cache for Vercel or SQLite for local development
if (process.env.VERCEL || process.env.USE_MEMORY_CACHE) {
  module.exports = require('./cache-memory');
  return;
}

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

class CacheService {
  constructor(dbPath = null) {
    // Use provided path or default to project root
    this.dbPath = dbPath || path.join(__dirname, '../../data/cache.db');
    
    // Ensure the directory exists
    const dir = path.dirname(this.dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    this.db = new Database(this.dbPath);
    this.initializeTables();
    
    // Set up database optimizations
    this.db.exec('PRAGMA journal_mode = WAL');
    this.db.exec('PRAGMA synchronous = NORMAL');
    this.db.exec('PRAGMA cache_size = 1000');
    this.db.exec('PRAGMA foreign_keys = ON');
  }

  /**
   * Initialize database tables
   */
  initializeTables() {
    // User tokens table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS user_tokens (
        user_id TEXT PRIMARY KEY,
        access_token TEXT NOT NULL,
        refresh_token TEXT,
        expires_at INTEGER NOT NULL,
        created_at INTEGER DEFAULT (strftime('%s', 'now')),
        updated_at INTEGER DEFAULT (strftime('%s', 'now'))
      )
    `);

    // Orders cache table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS orders_cache (
        order_id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        data TEXT NOT NULL,
        cached_at INTEGER DEFAULT (strftime('%s', 'now')),
        FOREIGN KEY (user_id) REFERENCES user_tokens (user_id) ON DELETE CASCADE
      )
    `);

    // Shipments cache table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS shipments_cache (
        shipment_id TEXT PRIMARY KEY,
        order_id TEXT,
        data TEXT NOT NULL,
        cached_at INTEGER DEFAULT (strftime('%s', 'now')),
        FOREIGN KEY (order_id) REFERENCES orders_cache (order_id) ON DELETE CASCADE
      )
    `);

    // Create indexes for better performance
    this.db.exec('CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders_cache (user_id)');
    this.db.exec('CREATE INDEX IF NOT EXISTS idx_orders_cached_at ON orders_cache (cached_at)');
    this.db.exec('CREATE INDEX IF NOT EXISTS idx_shipments_order_id ON shipments_cache (order_id)');
    this.db.exec('CREATE INDEX IF NOT EXISTS idx_shipments_cached_at ON shipments_cache (cached_at)');
    this.db.exec('CREATE INDEX IF NOT EXISTS idx_tokens_expires_at ON user_tokens (expires_at)');
  }

  /**
   * Save user tokens
   * @param {string} userId - User ID
   * @param {Object} tokens - Token data (access_token, refresh_token, expires_in)
   * @returns {boolean} Success status
   */
  saveTokens(userId, tokens) {
    try {
      const stmt = this.db.prepare(`
        INSERT OR REPLACE INTO user_tokens 
        (user_id, access_token, refresh_token, expires_at, updated_at)
        VALUES (?, ?, ?, ?, strftime('%s', 'now'))
      `);
      
      const expiresAt = Date.now() + (tokens.expires_in * 1000);
      
      stmt.run(
        userId,
        tokens.access_token,
        tokens.refresh_token || null,
        Math.floor(expiresAt / 1000)
      );
      
      return true;
    } catch (error) {
      console.error('Error saving tokens:', error);
      return false;
    }
  }

  /**
   * Get user tokens
   * @param {string} userId - User ID
   * @returns {Object|null} Token data or null if not found
   */
  getTokens(userId) {
    try {
      const stmt = this.db.prepare(`
        SELECT * FROM user_tokens WHERE user_id = ?
      `);
      
      const result = stmt.get(userId);
      
      if (!result) {
        return null;
      }
      
      // Check if token is expired
      const now = Math.floor(Date.now() / 1000);
      if (result.expires_at <= now) {
        // Token is expired, remove it
        this.removeTokens(userId);
        return null;
      }
      
      return {
        access_token: result.access_token,
        refresh_token: result.refresh_token,
        expires_at: result.expires_at * 1000, // Convert to milliseconds
        created_at: result.created_at * 1000,
        updated_at: result.updated_at * 1000
      };
    } catch (error) {
      console.error('Error getting tokens:', error);
      return null;
    }
  }

  /**
   * Remove user tokens
   * @param {string} userId - User ID
   * @returns {boolean} Success status
   */
  removeTokens(userId) {
    try {
      const stmt = this.db.prepare('DELETE FROM user_tokens WHERE user_id = ?');
      stmt.run(userId);
      return true;
    } catch (error) {
      console.error('Error removing tokens:', error);
      return false;
    }
  }

  /**
   * Cache order data
   * @param {string} orderId - Order ID
   * @param {string} userId - User ID
   * @param {Object} data - Order data to cache
   * @returns {boolean} Success status
   */
  cacheOrder(orderId, userId, data) {
    try {
      const stmt = this.db.prepare(`
        INSERT OR REPLACE INTO orders_cache 
        (order_id, user_id, data, cached_at)
        VALUES (?, ?, ?, strftime('%s', 'now'))
      `);
      
      stmt.run(orderId, userId, JSON.stringify(data));
      return true;
    } catch (error) {
      console.error('Error caching order:', error);
      return false;
    }
  }

  /**
   * Get cached order data
   * @param {string} orderId - Order ID
   * @param {number} maxAgeMinutes - Maximum age in minutes (default: 5)
   * @returns {Object|null} Cached order data or null if not found/expired
   */
  getCachedOrder(orderId, maxAgeMinutes = 5) {
    try {
      const stmt = this.db.prepare(`
        SELECT * FROM orders_cache 
        WHERE order_id = ? AND cached_at > strftime('%s', 'now') - ?
      `);
      
      const maxAgeSeconds = maxAgeMinutes * 60;
      const result = stmt.get(orderId, maxAgeSeconds);
      
      if (!result) {
        return null;
      }
      
      return {
        ...JSON.parse(result.data),
        _cached_at: result.cached_at * 1000 // Convert to milliseconds
      };
    } catch (error) {
      console.error('Error getting cached order:', error);
      return null;
    }
  }

  /**
   * Cache shipment data
   * @param {string} shipmentId - Shipment ID
   * @param {string} orderId - Associated order ID
   * @param {Object} data - Shipment data to cache
   * @returns {boolean} Success status
   */
  cacheShipment(shipmentId, orderId, data) {
    try {
      const stmt = this.db.prepare(`
        INSERT OR REPLACE INTO shipments_cache 
        (shipment_id, order_id, data, cached_at)
        VALUES (?, ?, ?, strftime('%s', 'now'))
      `);
      
      stmt.run(shipmentId, orderId, JSON.stringify(data));
      return true;
    } catch (error) {
      console.error('Error caching shipment:', error);
      return false;
    }
  }

  /**
   * Get cached shipment data
   * @param {string} shipmentId - Shipment ID
   * @param {number} maxAgeMinutes - Maximum age in minutes (default: 5)
   * @returns {Object|null} Cached shipment data or null if not found/expired
   */
  getCachedShipment(shipmentId, maxAgeMinutes = 5) {
    try {
      const stmt = this.db.prepare(`
        SELECT * FROM shipments_cache 
        WHERE shipment_id = ? AND cached_at > strftime('%s', 'now') - ?
      `);
      
      const maxAgeSeconds = maxAgeMinutes * 60;
      const result = stmt.get(shipmentId, maxAgeSeconds);
      
      if (!result) {
        return null;
      }
      
      return {
        ...JSON.parse(result.data),
        _cached_at: result.cached_at * 1000 // Convert to milliseconds
      };
    } catch (error) {
      console.error('Error getting cached shipment:', error);
      return null;
    }
  }

  /**
   * Get all cached orders for a user
   * @param {string} userId - User ID
   * @param {number} maxAgeMinutes - Maximum age in minutes (default: 5)
   * @returns {Array} Array of cached order data
   */
  getUserCachedOrders(userId, maxAgeMinutes = 5) {
    try {
      const stmt = this.db.prepare(`
        SELECT * FROM orders_cache 
        WHERE user_id = ? AND cached_at > strftime('%s', 'now') - ?
        ORDER BY cached_at DESC
      `);
      
      const maxAgeSeconds = maxAgeMinutes * 60;
      const results = stmt.all(userId, maxAgeSeconds);
      
      return results.map(result => ({
        ...JSON.parse(result.data),
        _cached_at: result.cached_at * 1000
      }));
    } catch (error) {
      console.error('Error getting user cached orders:', error);
      return [];
    }
  }

  /**
   * Clear expired cache entries
   * @param {number} maxAgeMinutes - Maximum age in minutes (default: 5)
   * @returns {Object} Cleanup statistics
   */
  clearExpiredCache(maxAgeMinutes = 5) {
    try {
      const maxAgeSeconds = maxAgeMinutes * 60;
      
      const ordersStmt = this.db.prepare(`
        DELETE FROM orders_cache 
        WHERE cached_at <= strftime('%s', 'now') - ?
      `);
      
      const shipmentsStmt = this.db.prepare(`
        DELETE FROM shipments_cache 
        WHERE cached_at <= strftime('%s', 'now') - ?
      `);
      
      const ordersDeleted = ordersStmt.run(maxAgeSeconds).changes;
      const shipmentsDeleted = shipmentsStmt.run(maxAgeSeconds).changes;
      
      return {
        ordersDeleted,
        shipmentsDeleted,
        totalDeleted: ordersDeleted + shipmentsDeleted
      };
    } catch (error) {
      console.error('Error clearing expired cache:', error);
      return { ordersDeleted: 0, shipmentsDeleted: 0, totalDeleted: 0 };
    }
  }

  /**
   * Clear all cache entries for a user
   * @param {string} userId - User ID
   * @returns {boolean} Success status
   */
  clearUserCache(userId) {
    try {
      const stmt = this.db.prepare('DELETE FROM orders_cache WHERE user_id = ?');
      stmt.run(userId);
      return true;
    } catch (error) {
      console.error('Error clearing user cache:', error);
      return false;
    }
  }

  /**
   * Get cache statistics
   * @returns {Object} Cache statistics
   */
  getStats() {
    try {
      const tokensCount = this.db.prepare('SELECT COUNT(*) as count FROM user_tokens').get().count;
      const ordersCount = this.db.prepare('SELECT COUNT(*) as count FROM orders_cache').get().count;
      const shipmentsCount = this.db.prepare('SELECT COUNT(*) as count FROM shipments_cache').get().count;
      
      const expiredTokens = this.db.prepare(`
        SELECT COUNT(*) as count FROM user_tokens 
        WHERE expires_at <= strftime('%s', 'now')
      `).get().count;
      
      const expiredOrders = this.db.prepare(`
        SELECT COUNT(*) as count FROM orders_cache 
        WHERE cached_at <= strftime('%s', 'now') - 300
      `).get().count;
      
      const expiredShipments = this.db.prepare(`
        SELECT COUNT(*) as count FROM shipments_cache 
        WHERE cached_at <= strftime('%s', 'now') - 300
      `).get().count;
      
      return {
        tokens: tokensCount,
        orders: ordersCount,
        shipments: shipmentsCount,
        expired: {
          tokens: expiredTokens,
          orders: expiredOrders,
          shipments: expiredShipments
        }
      };
    } catch (error) {
      console.error('Error getting cache stats:', error);
      return null;
    }
  }

  /**
   * Close database connection
   */
  close() {
    if (this.db) {
      this.db.close();
    }
  }

  /**
   * Run database vacuum to optimize storage
   */
  vacuum() {
    try {
      this.db.exec('VACUUM');
      return true;
    } catch (error) {
      console.error('Error vacuuming database:', error);
      return false;
    }
  }
}

module.exports = CacheService;