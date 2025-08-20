# MLTracker API Documentation

## Base URL
```
http://localhost:3000
```

## Authentication

All API endpoints require authentication via session cookies obtained through OAuth login.

### Auth Endpoints

#### Login with MercadoLibre
```
GET /auth/login
```
Redirects to MercadoLibre OAuth authorization page.

#### OAuth Callback
```
GET /auth/callback?code={code}&state={state}
```
Handles OAuth callback from MercadoLibre.

#### Logout
```
GET /auth/logout
```
Clears session and logs out user.

#### Check Auth Status
```
GET /auth/status
```
Response:
```json
{
  "authenticated": true,
  "user": {
    "id": "123456",
    "nickname": "username",
    "email": "user@example.com"
  }
}
```

## Orders API

### List User Orders
```
GET /api/orders?page=1&limit=20&status=all
```

Query Parameters:
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20)
- `status` (optional): Filter by status (all, pending, in_transit, delivered)

Response:
```json
{
  "success": true,
  "data": {
    "orders": [{
      "id": "123456789",
      "status": "shipped",
      "date_created": "2024-01-20T10:00:00Z",
      "items": [{
        "title": "Product Name",
        "quantity": 1,
        "unit_price": 1999.99,
        "picture_url": "https://..."
      }],
      "total_amount": 1999.99,
      "shipping": {
        "id": "987654321",
        "status": "shipped"
      }
    }],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 45
    }
  }
}
```

### Get Order Details
```
GET /api/orders/{orderId}
```

Response:
```json
{
  "success": true,
  "data": {
    "id": "123456789",
    "status": "shipped",
    "date_created": "2024-01-20T10:00:00Z",
    "date_closed": "2024-01-20T11:00:00Z",
    "items": [...],
    "payments": [...],
    "shipping": {...},
    "seller": {
      "id": "789456",
      "nickname": "SELLER_NAME"
    }
  }
}
```

### Get Order Statistics
```
GET /api/orders/stats/summary
```

Response:
```json
{
  "success": true,
  "data": {
    "total_orders": 45,
    "pending": 2,
    "in_transit": 5,
    "delivered": 38,
    "total_spent": 89999.50
  }
}
```

### Clear Order Cache
```
DELETE /api/orders/cache
```

Response:
```json
{
  "success": true,
  "message": "Cache cleared successfully"
}
```

## Shipments API

### Get Shipment Details
```
GET /api/shipments/{shipmentId}
```

Response:
```json
{
  "success": true,
  "data": {
    "id": "987654321",
    "status": "shipped",
    "substatus": "shipped_by_sender",
    "tracking_number": "OCA123456789",
    "carrier": "OCA",
    "estimated_delivery": "2024-01-25T23:59:59Z",
    "delivery_keyword": "MESA",
    "progress_percentage": 60,
    "days_until_delivery": 3,
    "receiver_address": {
      "street_name": "Av. Corrientes",
      "street_number": "1234",
      "city": "Buenos Aires",
      "state": "Capital Federal",
      "zip_code": "1043"
    }
  }
}
```

### Get Shipment History
```
GET /api/shipments/{shipmentId}/history
```

Response:
```json
{
  "success": true,
  "data": {
    "shipment_id": "987654321",
    "history": [{
      "date": "2024-01-20T10:00:00Z",
      "status": "ready_to_ship",
      "substatus": null,
      "message": "Package ready for pickup"
    }, {
      "date": "2024-01-21T14:00:00Z",
      "status": "shipped",
      "substatus": "shipped_by_sender",
      "message": "Package picked up by carrier"
    }]
  }
}
```

### Get Shipment Status
```
GET /api/shipments/{shipmentId}/status
```

Response:
```json
{
  "success": true,
  "data": {
    "status": "shipped",
    "status_text": "En camino",
    "is_delivered": false,
    "last_update": "2024-01-21T14:00:00Z"
  }
}
```

### Get Order Shipments
```
GET /api/shipments/order/{orderId}
```

Response:
```json
{
  "success": true,
  "data": [{
    "id": "987654321",
    "status": "shipped",
    "tracking_number": "OCA123456789"
  }]
}
```

### Force Refresh Shipment
```
POST /api/shipments/{shipmentId}/refresh
```

Response:
```json
{
  "success": true,
  "data": {...},
  "message": "Shipment data refreshed"
}
```

## Error Responses

All endpoints may return error responses in the following format:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": {}
  }
}
```

Common error codes:
- `UNAUTHORIZED`: User not authenticated
- `NOT_FOUND`: Resource not found
- `API_ERROR`: MercadoLibre API error
- `RATE_LIMITED`: Too many requests
- `INVALID_TOKEN`: Access token expired or invalid
- `INTERNAL_ERROR`: Server error

## Rate Limiting

API endpoints are rate limited to:
- 100 requests per 15 minutes per IP address
- Additional MercadoLibre API rate limits apply

## Caching

- Orders are cached for 5 minutes
- Shipment data is cached for 5 minutes
- Shipment history is cached for 2 minutes
- Cache can be manually cleared using the cache endpoints

## WebSocket Events (Future)

Planned WebSocket support for real-time updates:
- `order:updated` - Order status changed
- `shipment:updated` - Shipment status changed
- `delivery:completed` - Package delivered