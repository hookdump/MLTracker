const axios = require('axios');

class MercadoLibreAPI {
  constructor() {
    this.baseURL = 'https://api.mercadolibre.com';
    this.client = axios.create({
      baseURL: this.baseURL,
      timeout: 15000,
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      }
    });

    // Add response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error) => this.handleError(error)
    );
  }

  /**
   * Get user's orders from MercadoLibre
   * @param {string} accessToken - User's access token
   * @param {string} userId - User's ID
   * @param {Object} options - Query options (limit, offset, sort)
   * @returns {Promise<Object>} Orders data
   */
  async getUserOrders(accessToken, userId, options = {}) {
    try {
      const params = {
        seller: userId,
        access_token: accessToken,
        limit: options.limit || 50,
        offset: options.offset || 0,
        sort: options.sort || 'date_desc'
      };

      const response = await this.retryRequest(() =>
        this.client.get(`/orders/search`, { params })
      );

      return response.data;
    } catch (error) {
      throw new Error(`Failed to get user orders: ${error.message}`);
    }
  }

  /**
   * Get specific order details
   * @param {string} accessToken - User's access token
   * @param {string} orderId - Order ID
   * @returns {Promise<Object>} Order details
   */
  async getOrderDetails(accessToken, orderId) {
    try {
      const params = { access_token: accessToken };
      
      const response = await this.retryRequest(() =>
        this.client.get(`/orders/${orderId}`, { params })
      );

      return response.data;
    } catch (error) {
      throw new Error(`Failed to get order details: ${error.message}`);
    }
  }

  /**
   * Get shipment tracking details
   * @param {string} accessToken - User's access token
   * @param {string} shipmentId - Shipment ID
   * @returns {Promise<Object>} Shipment tracking data
   */
  async getShipmentDetails(accessToken, shipmentId) {
    try {
      const params = { access_token: accessToken };
      
      const response = await this.retryRequest(() =>
        this.client.get(`/shipments/${shipmentId}`, { params })
      );

      return response.data;
    } catch (error) {
      throw new Error(`Failed to get shipment details: ${error.message}`);
    }
  }

  /**
   * Get shipment tracking history
   * @param {string} accessToken - User's access token
   * @param {string} shipmentId - Shipment ID
   * @returns {Promise<Object>} Shipment history data
   */
  async getShipmentHistory(accessToken, shipmentId) {
    try {
      const params = { access_token: accessToken };
      
      const response = await this.retryRequest(() =>
        this.client.get(`/shipments/${shipmentId}/tracking`, { params })
      );

      return response.data;
    } catch (error) {
      throw new Error(`Failed to get shipment history: ${error.message}`);
    }
  }

  /**
   * Refresh expired access token
   * @param {string} refreshToken - Refresh token
   * @param {string} clientId - Application client ID
   * @param {string} clientSecret - Application client secret
   * @returns {Promise<Object>} New token data
   */
  async refreshToken(refreshToken, clientId, clientSecret) {
    try {
      const data = {
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: clientId,
        client_secret: clientSecret
      };

      const response = await this.retryRequest(() =>
        this.client.post('/oauth/token', data)
      );

      return response.data;
    } catch (error) {
      throw new Error(`Failed to refresh token: ${error.message}`);
    }
  }

  /**
   * Get user profile information
   * @param {string} accessToken - User's access token
   * @param {string} userId - User's ID
   * @returns {Promise<Object>} User profile data
   */
  async getUserProfile(accessToken, userId) {
    try {
      const params = { access_token: accessToken };
      
      const response = await this.retryRequest(() =>
        this.client.get(`/users/${userId}`, { params })
      );

      return response.data;
    } catch (error) {
      throw new Error(`Failed to get user profile: ${error.message}`);
    }
  }

  /**
   * Retry request with exponential backoff
   * @param {Function} requestFn - Function that makes the request
   * @param {number} maxRetries - Maximum number of retries
   * @returns {Promise} Request response
   */
  async retryRequest(requestFn, maxRetries = 3) {
    let lastError;
    
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await requestFn();
      } catch (error) {
        lastError = error;
        
        // Don't retry on client errors (4xx)
        if (error.response?.status >= 400 && error.response?.status < 500) {
          throw error;
        }
        
        // Don't retry on the last attempt
        if (attempt === maxRetries) {
          break;
        }
        
        // Calculate delay: 1s, 2s, 4s
        const delay = Math.pow(2, attempt) * 1000;
        await this.sleep(delay);
        
        console.log(`Retrying request, attempt ${attempt + 1}/${maxRetries + 1}`);
      }
    }
    
    throw lastError;
  }

  /**
   * Handle API errors
   * @param {Object} error - Axios error object
   * @throws {Error} Formatted error
   */
  handleError(error) {
    if (error.response) {
      // Server responded with error status
      const { status, data } = error.response;
      
      switch (status) {
        case 400:
          throw new Error(`Bad request: ${data.message || 'Invalid parameters'}`);
        case 401:
          throw new Error('Unauthorized: Invalid or expired access token');
        case 403:
          throw new Error('Forbidden: Insufficient permissions');
        case 404:
          throw new Error('Not found: Resource does not exist');
        case 429:
          throw new Error('Rate limit exceeded: Too many requests');
        case 500:
          throw new Error('Internal server error: MercadoLibre API issue');
        default:
          throw new Error(`API error ${status}: ${data.message || 'Unknown error'}`);
      }
    } else if (error.request) {
      // Request was made but no response received
      throw new Error('Network error: Unable to reach MercadoLibre API');
    } else {
      // Something else happened
      throw new Error(`Request error: ${error.message}`);
    }
  }

  /**
   * Sleep for specified milliseconds
   * @param {number} ms - Milliseconds to sleep
   * @returns {Promise} Promise that resolves after delay
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Check if token needs refresh (expires in less than 5 minutes)
   * @param {number} expiresAt - Token expiration timestamp
   * @returns {boolean} True if token needs refresh
   */
  static needsRefresh(expiresAt) {
    const fiveMinutes = 5 * 60 * 1000; // 5 minutes in milliseconds
    return Date.now() >= (expiresAt - fiveMinutes);
  }
}

module.exports = MercadoLibreAPI;