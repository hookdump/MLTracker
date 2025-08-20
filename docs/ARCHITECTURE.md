# MLTracker - Arquitectura del Sistema

## Stack Tecnológico

### Backend
- **Node.js + Express**: Servidor web simple y eficiente
- **SQLite**: Base de datos local para caché (sin servidor adicional)
- **Passport.js**: Manejo de autenticación OAuth 2.0

### Frontend  
- **HTML + CSS + Vanilla JS**: Sin frameworks, ultra minimalista
- **EJS**: Templates del lado del servidor
- **CSS Grid/Flexbox**: Layout responsive moderno

## Estructura del Proyecto

```
MLTracker/
├── docs/                  # Documentación técnica
│   ├── ARCHITECTURE.md   # Este archivo
│   ├── API.md            # Documentación de endpoints
│   └── SETUP.md          # Guía de instalación
├── src/
│   ├── config/           # Configuración y variables de entorno
│   │   └── config.js
│   ├── services/         # Lógica de negocio
│   │   ├── mlApi.js     # Cliente de MercadoLibre API
│   │   └── cache.js     # Gestión de caché local
│   ├── routes/           # Rutas de Express
│   │   ├── auth.js      # Rutas de autenticación
│   │   ├── orders.js    # Rutas de órdenes
│   │   └── index.js     # Rutas principales
│   ├── middleware/       
│   │   └── auth.js      # Verificación de autenticación
│   ├── utils/            
│   │   └── helpers.js   # Funciones auxiliares
│   └── app.js           # Entry point de la aplicación
├── public/               # Assets estáticos
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   └── main.js
│   └── images/
├── views/                # Templates EJS
│   ├── layouts/
│   │   └── main.ejs
│   ├── pages/
│   │   ├── login.ejs
│   │   ├── dashboard.ejs
│   │   └── order.ejs
│   └── partials/
│       ├── header.ejs
│       └── footer.ejs
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Flujo de Datos

1. **Autenticación**: Usuario → OAuth → MercadoLibre → Token → Session
2. **Consultas**: Cliente → Express → Cache Check → ML API → Response
3. **Cache**: SQLite almacena tokens y datos frecuentes (5 min TTL)

## Decisiones de Diseño

### ¿Por qué este stack?
- **Sin frameworks frontend**: Reduce complejidad y tamaño
- **SQLite**: No requiere servidor de DB separado
- **EJS**: Server-side rendering es más simple que SPA
- **Passport.js**: Manejo robusto de OAuth

### Principios
1. **KISS**: Keep It Simple, Stupid
2. **DRY**: Don't Repeat Yourself
3. **YAGNI**: You Aren't Gonna Need It

## Endpoints Principales

- `GET /`: Landing page o dashboard
- `GET /auth/login`: Iniciar OAuth flow
- `GET /auth/callback`: OAuth callback
- `GET /auth/logout`: Cerrar sesión
- `GET /api/orders`: Obtener órdenes del usuario
- `GET /api/orders/:id`: Detalle de orden
- `GET /api/shipments/:id`: Tracking de envío

## Seguridad

- Tokens almacenados en sesión server-side
- HTTPS obligatorio en producción
- Rate limiting en endpoints
- Sanitización de inputs
- CSRF protection

## Performance

- Cache de 5 minutos para órdenes
- Lazy loading de imágenes
- Compresión gzip
- Minificación de assets en producción