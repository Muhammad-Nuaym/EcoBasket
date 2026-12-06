const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

// Load environment variables from .env (in production, platform env vars take precedence)
dotenv.config();

const app = express();

// Trust Render / reverse-proxy headers
app.set('trust proxy', 1);

/**
 * Parses comma-separated CLIENT_URL origins, stripping trailing slashes.
 */
const getAllowedOrigins = () => {
  const raw = process.env.CLIENT_URL || 'http://localhost:5173';
  return raw
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
};

// Middleware
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests without an Origin header (health checks, server-to-server, curl)
      if (!origin) {
        return callback(null, true);
      }

      const normalizedOrigin = origin.replace(/\/+$/, '');
      const allowedOrigins = getAllowedOrigins();

      if (allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }

      return callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static images if stored locally in backend/public
app.use('/images', express.static(path.join(__dirname, 'public', 'images')));

// Root & health check endpoints
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'EcoBasket API',
    health: '/api/health',
  });
});

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'EcoBasket API is running smoothly',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

// Mount API routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/cart', require('./routes/cartRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/newsletter', require('./routes/newsletterRoutes'));

// 404 & Error handling middleware
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  if (!process.env.JWT_SECRET?.trim()) {
    console.error('Startup Error: JWT_SECRET environment variable is required.');
    process.exit(1);
  }

  await connectDB();
  app.listen(PORT, () => {
    console.log(`EcoBasket backend server running on port ${PORT}`);
  });
};

// Only start listening when executed directly (allows importing app in tests)
if (require.main === module) {
  startServer();
}

module.exports = app;
