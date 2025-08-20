# MLTracker 📦

Track your MercadoLibre purchases and deliveries in real-time.

## Features

- 🔐 Secure OAuth login with your MercadoLibre account
- 📦 View all active purchases and their status
- 🚚 Real-time shipment tracking
- 📅 Estimated delivery dates
- 🔑 Delivery keywords for package reception
- 📊 Purchase history

## Quick Start

1. Clone the repository
2. Copy `.env.example` to `.env` and configure your MercadoLibre app credentials
3. Install dependencies: `npm install`
4. Run development server: `npm run dev`
5. Open http://localhost:3000

## Documentation

- [Architecture](docs/ARCHITECTURE.md) - System design and technical decisions
- [API Documentation](docs/API.md) - Endpoint reference
- [Setup Guide](docs/SETUP.md) - Detailed installation instructions

## Tech Stack

- Node.js + Express
- EJS Templates
- SQLite for local caching
- MercadoLibre OAuth 2.0

## License

MIT