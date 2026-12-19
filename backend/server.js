import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import mongoSanitize from 'express-mongo-sanitize';
import env from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { errorHandler, notFound } from './middleware/error.js';
import { initSocket } from './services/socket.service.js';
import { UPLOAD_DIR } from './services/image.service.js';
import { startCleanupJob } from './services/cleanup.service.js';
import authRoutes from './routes/auth.routes.js';
import productRoutes from './routes/product.routes.js';
import categoryRoutes from './routes/category.routes.js';
import orderRoutes from './routes/order.routes.js';
import cartRoutes from './routes/cart.routes.js';
import userRoutes from './routes/user.routes.js';
import miscRoutes from './routes/misc.routes.js';
import chatRoutes from './routes/chat.routes.js';
import commerceRoutes from './routes/commerce.routes.js';
import Product from './models/Product.js';
import { bootstrapDatabase } from './utils/seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: {
      directives: {
        'img-src': ["'self'", 'data:', 'blob:', 'https:'],
        'script-src': ["'self'", 'https://accounts.google.com'],
        'frame-src': ["'self'", 'https://accounts.google.com', 'https://www.google.com', 'https://maps.google.com'],
        'connect-src': ["'self'", 'ws:', 'wss:', 'https://accounts.google.com'],
        'font-src': ["'self'", 'https:', 'data:'],
        'style-src': ["'self'", "'unsafe-inline'", 'https:'],
      },
    },
  }),
);
app.use(
  cors({
    origin: (origin, callback) => {
      // Same-origin requests (API serves the built site) often omit Origin.
      if (!origin || origin === env.clientUrl) return callback(null, true);
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  }),
);
app.use(compression());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use(cookieParser());
app.use(mongoSanitize());
if (!env.isProd) app.use(morgan('dev'));

app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));

app.get('/api/health', (_req, res) => res.json({ success: true, status: 'ok', time: new Date().toISOString() }));

app.use('/api', apiLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/users', userRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api', commerceRoutes);
app.use('/api', miscRoutes);

app.get('/robots.txt', (req, res) => {
  const base = `${req.protocol}://${req.get('host')}`;
  res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /account\nDisallow: /checkout\nSitemap: ${base}/sitemap.xml\n`);
});

app.get('/sitemap.xml', async (req, res, next) => {
  try {
    const base = `${req.protocol}://${req.get('host')}`;
    const pages = ['', '/products', '/cctv', '/about', '/contact', '/faq', '/privacy', '/terms', '/returns', '/shipping', '/warranty', '/track-order'];
    const products = await Product.find({ isActive: true }).select('slug updatedAt').lean();
    const urls = [
      ...pages.map((p) => `<url><loc>${base}${p || '/'}</loc></url>`),
      ...products.map((p) => `<url><loc>${base}/products/${p.slug}</loc><lastmod>${new Date(p.updatedAt).toISOString()}</lastmod></url>`),
    ];
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`);
  } catch (err) {
    next(err);
  }
});

// In production the API can also serve the built frontend.
if (env.isProd) {
  const dist = path.join(__dirname, '..', 'frontend', 'dist');
  app.use(express.static(dist));
  app.get(/^\/(?!api|uploads).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use(notFound);
app.use(errorHandler);

const start = async () => {
  await connectDB();
  // Creates the admin account and empty starter categories when they are missing
  // (local database, Atlas, or any other MONGO_URI).
  await bootstrapDatabase({ quiet: true });
  startCleanupJob();

  const server = http.createServer(app);
  initSocket(server);
  server.listen(env.port, () => {
    console.log(`[server] ProMech Solutions API running on http://localhost:${env.port} (${env.nodeEnv})`);
  });

  const shutdown = async (signal) => {
    console.log(`[server] ${signal} received, shutting down`);
    server.close();
    await disconnectDB();
    process.exit(0);
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
};

start().catch((err) => {
  console.error('[server] Failed to start:', err);
  process.exit(1);
});

export default app;
