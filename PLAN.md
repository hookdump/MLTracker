# MLTracker - Plan de Desarrollo

## ✅ Viabilidad: CONFIRMADA

La API de MercadoLibre **SÍ soporta** el acceso a datos de compras personales como comprador/usuario. Es posible desarrollar una aplicación para trackear tus compras activas, fechas de entrega estimadas, y historial de compras.

## Autenticación

### OAuth 2.0 Flow
- **Tipo**: Authorization Code Grant (Server Side)
- **Scopes disponibles**: `read`, `write`, `offline_access`
- **Tokens**: 
  - Access token: válido por 6 horas
  - Refresh token: válido por 6 meses (un solo uso)

### Proceso de autenticación
1. Redirigir al usuario a: `https://auth.mercadolibre.com.ar/authorization`
2. Usuario autoriza la aplicación con su cuenta personal
3. Recibir código de autorización
4. Intercambiar código por access token
5. Usar access token para llamadas a la API

## Endpoints Relevantes para Comprador

### 1. Búsqueda de Órdenes del Comprador
```
GET /orders/search?buyer={BUYER_ID}
Authorization: Bearer {ACCESS_TOKEN}
```

**Datos que retorna:**
- Estado de la orden
- Información de items comprados
- Detalles de pago
- Información de envío
- Estado del feedback
- Fechas de creación y actualización

### 2. Detalle de Orden Específica
```
GET /orders/{ORDER_ID}
Authorization: Bearer {ACCESS_TOKEN}
```

**Información disponible:**
- Estado detallado de la orden
- Items con descripciones y cantidades
- Montos y métodos de pago
- Información completa del envío
- Datos del vendedor

### 3. Tracking de Envíos
```
GET /marketplace/shipments/{SHIPMENT_ID}
Headers: x-format-new: true
Authorization: Bearer {ACCESS_TOKEN}
```

**Datos de envío:**
- Estado actual del envío
- Dirección de entrega
- Código de tracking
- Transportista

### 4. Historial de Envío
```
GET /marketplace/shipments/{SHIPMENT_ID}/history
Authorization: Bearer {ACCESS_TOKEN}
```

**Historial incluye:**
- Todos los cambios de estado
- Fechas de cada actualización
- Sub-estados detallados

### 5. Información del Usuario
```
GET /users/{USER_ID}
Authorization: Bearer {ACCESS_TOKEN}
```

**Datos del usuario:**
- Información básica del perfil
- Direcciones registradas

### 6. Direcciones del Usuario
```
GET /users/{USER_ID}/addresses
Authorization: Bearer {ACCESS_TOKEN}
```

## Estados de Órdenes

### Estados principales:
- `confirmed`: Orden confirmada
- `payment_required`: Esperando pago
- `payment_in_process`: Procesando pago
- `paid`: Pagado
- `cancelled`: Cancelado

### Estados de Envío:
- `pending`: Pago recibido, preparando envío
- `ready_to_ship`: Listo para enviar
- `shipped`: En camino
- `delivered`: Entregado
- `not_delivered`: No entregado

## Funcionalidades Posibles para MLTracker

### MVP (Minimum Viable Product)
1. ✅ **Login con cuenta de MercadoLibre** (OAuth)
2. ✅ **Ver compras activas** (órdenes no entregadas)
3. ✅ **Estado de cada compra** (pagado, enviado, etc.)
4. ✅ **Tracking de envíos** con número de seguimiento
5. ✅ **Fecha estimada de entrega**
6. ✅ **Palabra clave para recibir** (si aplica, desde detalles del envío)

### Features Adicionales
1. ✅ **Historial de compras pasadas**
2. ✅ **Filtros por estado**
3. ✅ **Búsqueda por producto o vendedor**
4. ✅ **Notificaciones de cambios de estado**
5. ✅ **Exportar historial de compras**

## Consideraciones Técnicas

### Limitaciones de la API
- Rate limiting: verificar límites específicos
- Tokens expiran cada 6 horas (implementar refresh automático)
- Algunos datos pueden requerir permisos adicionales

### Stack Tecnológico Sugerido
- **Backend**: Node.js + Express
- **Autenticación**: Passport.js con estrategia OAuth2
- **Base de datos**: MongoDB o PostgreSQL para caché local
- **Frontend**: React o Vue.js
- **Notificaciones**: WebSockets o polling periódico

### Seguridad
- Nunca almacenar tokens en el frontend
- Implementar HTTPS obligatorio
- Encriptar tokens en base de datos
- Implementar CSRF protection

## Próximos Pasos

1. Registrar aplicación en MercadoLibre Developers
2. Obtener App ID y Secret Key
3. Configurar URLs de redirect para OAuth
4. Implementar flujo de autenticación
5. Crear servicio para consultar órdenes
6. Desarrollar interfaz de usuario
7. Implementar tracking en tiempo real
8. Testing con cuenta personal

## Conclusión

El proyecto es **100% viable**. La API de MercadoLibre proporciona todos los endpoints necesarios para que un usuario pueda trackear sus compras personales, ver estados de envío, fechas estimadas de entrega y acceder a su historial completo de compras.