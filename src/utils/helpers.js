/**
 * Helper functions for MLTracker application
 */

/**
 * Format date for display
 * @param {string|Date} date - Date to format
 * @param {Object} options - Formatting options
 * @returns {string} Formatted date string
 */
function formatDate(date, options = {}) {
  if (!date) return null;
  
  try {
    const dateObj = new Date(date);
    
    // Check if date is valid
    if (isNaN(dateObj.getTime())) {
      return null;
    }
    
    const defaultOptions = {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'America/Argentina/Buenos_Aires', // MercadoLibre's primary timezone
      ...options
    };
    
    return dateObj.toLocaleDateString('es-AR', defaultOptions);
  } catch (error) {
    console.error('Error formatting date:', error);
    return null;
  }
}

/**
 * Calculate days until delivery
 * @param {string|Date} estimatedDate - Estimated delivery date
 * @returns {number|null} Number of days until delivery (negative if overdue)
 */
function calculateDaysUntilDelivery(estimatedDate) {
  if (!estimatedDate) return null;
  
  try {
    const deliveryDate = new Date(estimatedDate);
    const currentDate = new Date();
    
    // Check if date is valid
    if (isNaN(deliveryDate.getTime())) {
      return null;
    }
    
    // Reset time to beginning of day for accurate day calculation
    deliveryDate.setHours(0, 0, 0, 0);
    currentDate.setHours(0, 0, 0, 0);
    
    const timeDiff = deliveryDate.getTime() - currentDate.getTime();
    const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));
    
    return daysDiff;
  } catch (error) {
    console.error('Error calculating days until delivery:', error);
    return null;
  }
}

/**
 * Map MercadoLibre order status codes to user-friendly text
 * @param {string} status - Order status code
 * @returns {string} User-friendly status text
 */
function getOrderStatus(status) {
  const statusMap = {
    // Payment statuses
    'confirmed': 'Confirmado',
    'payment_required': 'Pago Requerido',
    'payment_in_process': 'Procesando Pago',
    'partially_paid': 'Parcialmente Pagado',
    'paid': 'Pagado',
    
    // Fulfillment statuses
    'handling': 'Preparando Envío',
    'ready_to_ship': 'Listo para Enviar',
    'shipped': 'Enviado',
    'delivered': 'Entregado',
    
    // Problem statuses
    'not_delivered': 'No Entregado',
    'cancelled': 'Cancelado',
    'invalid': 'Inválido',
    
    // Other statuses
    'closed': 'Cerrado',
    'under_review': 'En Revisión'
  };
  
  return statusMap[status] || status?.charAt(0).toUpperCase() + status?.slice(1) || 'Desconocido';
}

/**
 * Map shipment status codes to user-friendly text
 * @param {string} status - Shipment status code
 * @returns {string} User-friendly status text
 */
function getShipmentStatus(status) {
  const statusMap = {
    'ready_to_ship': 'Listo para Enviar',
    'shipped': 'Enviado',
    'in_transit': 'En Tránsito',
    'out_for_delivery': 'En Reparto',
    'delivered': 'Entregado',
    'not_delivered': 'No Entregado',
    'returned_to_sender': 'Devuelto al Remitente',
    'cancelled': 'Cancelado',
    'lost': 'Perdido',
    'damaged': 'Dañado'
  };
  
  return statusMap[status] || status?.charAt(0).toUpperCase() + status?.slice(1) || 'Desconocido';
}

/**
 * Extract relevant tracking information from shipment data
 * @param {Object} shipmentData - Raw shipment data from API
 * @returns {Object} Extracted tracking information
 */
function extractTrackingInfo(shipmentData) {
  if (!shipmentData) return {};
  
  const trackingInfo = {
    tracking_number: null,
    carrier: null,
    status_display: getShipmentStatus(shipmentData.status),
    progress_percentage: 0
  };
  
  // Extract tracking number
  if (shipmentData.tracking_number) {
    trackingInfo.tracking_number = shipmentData.tracking_number;
  } else if (shipmentData.tracking?.tracking_number) {
    trackingInfo.tracking_number = shipmentData.tracking.tracking_number;
  }
  
  // Extract carrier information
  if (shipmentData.logistic_type) {
    trackingInfo.carrier = shipmentData.logistic_type;
  } else if (shipmentData.shipping_option?.name) {
    trackingInfo.carrier = shipmentData.shipping_option.name;
  }
  
  // Calculate progress percentage based on status
  const progressMap = {
    'ready_to_ship': 10,
    'shipped': 25,
    'in_transit': 50,
    'out_for_delivery': 80,
    'delivered': 100,
    'not_delivered': 90,
    'returned_to_sender': 0,
    'cancelled': 0,
    'lost': 0,
    'damaged': 0
  };
  
  trackingInfo.progress_percentage = progressMap[shipmentData.status] || 0;
  
  // Extract latest tracking event
  if (shipmentData.tracking?.events && shipmentData.tracking.events.length > 0) {
    const latestEvent = shipmentData.tracking.events[0];
    trackingInfo.latest_event = {
      description: latestEvent.description || latestEvent.status,
      location: latestEvent.location,
      date: latestEvent.date,
      date_formatted: formatDate(latestEvent.date)
    };
  }
  
  return trackingInfo;
}

/**
 * Format currency amount
 * @param {number} amount - Amount to format
 * @param {string} currency - Currency code (default: ARS)
 * @returns {string} Formatted currency string
 */
function formatCurrency(amount, currency = 'ARS') {
  if (amount === null || amount === undefined) return null;
  
  try {
    const formatter = new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2
    });
    
    return formatter.format(amount);
  } catch (error) {
    console.error('Error formatting currency:', error);
    return `${currency} ${amount.toFixed(2)}`;
  }
}

/**
 * Get relative time string (e.g., "2 hours ago", "in 3 days")
 * @param {string|Date} date - Date to compare
 * @returns {string} Relative time string
 */
function getRelativeTime(date) {
  if (!date) return null;
  
  try {
    const dateObj = new Date(date);
    const now = new Date();
    
    if (isNaN(dateObj.getTime())) {
      return null;
    }
    
    const diffMs = dateObj.getTime() - now.getTime();
    const diffMins = Math.round(diffMs / 60000);
    const diffHours = Math.round(diffMs / 3600000);
    const diffDays = Math.round(diffMs / 86400000);
    
    if (Math.abs(diffMins) < 60) {
      return diffMins === 0 ? 'ahora' :
             diffMins > 0 ? `en ${diffMins} minuto${diffMins !== 1 ? 's' : ''}` :
             `hace ${Math.abs(diffMins)} minuto${Math.abs(diffMins) !== 1 ? 's' : ''}`;
    }
    
    if (Math.abs(diffHours) < 24) {
      return diffHours > 0 ? `en ${diffHours} hora${diffHours !== 1 ? 's' : ''}` :
             `hace ${Math.abs(diffHours)} hora${Math.abs(diffHours) !== 1 ? 's' : ''}`;
    }
    
    if (Math.abs(diffDays) < 7) {
      return diffDays > 0 ? `en ${diffDays} día${diffDays !== 1 ? 's' : ''}` :
             `hace ${Math.abs(diffDays)} día${Math.abs(diffDays) !== 1 ? 's' : ''}`;
    }
    
    // For longer periods, just return formatted date
    return formatDate(date, { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  } catch (error) {
    console.error('Error calculating relative time:', error);
    return null;
  }
}

/**
 * Validate MercadoLibre ID format
 * @param {string} id - ID to validate
 * @returns {boolean} True if valid format
 */
function isValidMLId(id) {
  if (!id) return false;
  
  // MercadoLibre IDs are typically numeric strings
  return /^\d+$/.test(id.toString());
}

/**
 * Extract item information from order data
 * @param {Object} orderData - Order data from API
 * @returns {Array} Array of item information
 */
function extractOrderItems(orderData) {
  if (!orderData?.order_items) return [];
  
  return orderData.order_items.map(item => ({
    id: item.item?.id,
    title: item.item?.title,
    quantity: item.quantity,
    unit_price: item.unit_price,
    total_price: item.unit_price * item.quantity,
    currency_id: item.currency_id,
    thumbnail: item.item?.thumbnail,
    permalink: item.item?.permalink,
    condition: item.item?.condition,
    category_id: item.item?.category_id
  }));
}

/**
 * Calculate order totals and summary
 * @param {Object} orderData - Order data from API
 * @returns {Object} Order summary with totals
 */
function calculateOrderSummary(orderData) {
  if (!orderData) return {};
  
  const items = extractOrderItems(orderData);
  const itemsTotal = items.reduce((sum, item) => sum + item.total_price, 0);
  
  return {
    items_count: items.length,
    items_total: itemsTotal,
    shipping_cost: orderData.shipping?.cost || 0,
    total_amount: orderData.total_amount || 0,
    currency_id: orderData.currency_id || 'ARS',
    taxes: orderData.taxes || 0,
    
    // Formatted versions
    items_total_formatted: formatCurrency(itemsTotal, orderData.currency_id),
    shipping_cost_formatted: formatCurrency(orderData.shipping?.cost, orderData.currency_id),
    total_amount_formatted: formatCurrency(orderData.total_amount, orderData.currency_id)
  };
}

/**
 * Sanitize string for safe display
 * @param {string} str - String to sanitize
 * @returns {string} Sanitized string
 */
function sanitizeString(str) {
  if (!str) return '';
  
  return str
    .replace(/[<>]/g, '') // Remove potential HTML tags
    .replace(/\s+/g, ' ') // Normalize whitespace
    .trim();
}

/**
 * Parse MercadoLibre date string
 * @param {string} dateString - Date string from ML API
 * @returns {Date|null} Parsed date or null if invalid
 */
function parseMLDate(dateString) {
  if (!dateString) return null;
  
  try {
    // MercadoLibre typically uses ISO 8601 format
    const date = new Date(dateString);
    return isNaN(date.getTime()) ? null : date;
  } catch (error) {
    console.error('Error parsing ML date:', error);
    return null;
  }
}

module.exports = {
  formatDate,
  calculateDaysUntilDelivery,
  getOrderStatus,
  getShipmentStatus,
  extractTrackingInfo,
  formatCurrency,
  getRelativeTime,
  isValidMLId,
  extractOrderItems,
  calculateOrderSummary,
  sanitizeString,
  parseMLDate
};