// ============================================
// Scan & Go - Main Server Entry Point
// ============================================
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const path = require('path');
require('dotenv').config();

const app = express();

// ============================================
// Security Middleware
// ============================================
app.use(helmet({ contentSecurityPolicy: false }));
app.use(mongoSanitize()); // Prevent NoSQL injection
app.use(cors({ origin: '*', credentials: true }));

// Rate Limiting
const limiter = rateLimit({
  windowMs: (process.env.RATE_LIMIT_WINDOW || 15) * 60 * 1000,
  max: process.env.RATE_LIMIT_MAX || 100,
  message: { error: 'Too many requests, please try again later.' }
});
app.use('/api/', limiter);

// ============================================
// Body Parsing & Logging
// ============================================
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(morgan('dev'));

// ============================================
// Static Files
// ============================================
app.use(express.static(path.join(__dirname, 'frontend')));
app.use('/invoices', express.static(path.join(__dirname, 'invoices')));

// ============================================
// API Routes
// ============================================
const authRoutes = require('./backend/routes/authRoutes');
const productRoutes = require('./backend/routes/productRoutes');
const cartRoutes = require('./backend/routes/cartRoutes');
const orderRoutes = require('./backend/routes/orderRoutes');
const paymentRoutes = require('./backend/routes/paymentRoutes');
const adminRoutes = require('./backend/routes/adminRoutes');
const barcodeRoutes = require('./backend/routes/barcodeRoutes');
const recommendRoutes = require('./backend/routes/recommendRoutes');
const analyticsRoutes = require('./backend/routes/analyticsRoutes');
const wishlistRoutes = require('./backend/routes/wishlistRoutes');
const reviewRoutes = require('./backend/routes/reviewRoutes');

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/barcode', barcodeRoutes);
app.use('/api/recommend', recommendRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/reviews', reviewRoutes);

// ============================================
// Serve Frontend (SPA fallback)
// ============================================
app.get('/admin.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'admin.html'));
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

// ============================================
// Global Error Handler
// ============================================
app.use((err, req, res, next) => {
  console.error('❌ Error:', err.message);
  res.status(err.statusCode || 500).json({
    success: false,
    error: err.message || 'Internal Server Error'
  });
});

// ============================================
// Database Connection & Server Start
// ============================================
const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/scanandgo')
  .then(() => {
    console.log('✅ MongoDB Connected Successfully');
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 Scan & Go Server running on http://localhost:${PORT}`);
      console.log(`📱 Phone Access: http://192.168.0.102:${PORT}`);
      console.log(`📊 Admin Dashboard: http://localhost:${PORT}/admin.html`);
    });
  })
  .catch(err => {
    console.error('❌ MongoDB Connection Failed:', err.message);
    process.exit(1);
  });

module.exports = app;
