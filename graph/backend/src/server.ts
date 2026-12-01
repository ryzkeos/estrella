import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { config } from './config.js';
import './db/connection.js';
import { upload_dir } from './middleware/upload.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import storeRoutes from './routes/stores.js';
import catalogRoutes from './routes/catalog.js';
import graphRoutes from './routes/graph.js';
import adminRoutes from './routes/admin.js';
import { pendingOsmFiles } from './osm/importer.js';
import { seed_categories } from './seed/accounts.js';

seed_categories();

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' }, contentSecurityPolicy: false }));
app.use(cors({
  origin: config.corsOrigin,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  message: { code: 'RATE_LIMITED', message: 'Too many requests, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

const auth_limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxAuthRequests,
  message: { code: 'RATE_LIMITED', message: 'Too many attempts, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
  skip: req => req.path === '/logout' || req.path === '/me',
});

app.use(limiter);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use('/uploads', express.static(upload_dir));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', auth_limiter, authRoutes);
app.use('/api/stores', storeRoutes);
app.use('/api', catalogRoutes);
app.use('/api/graph', graphRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(config.port, () => {
  console.log(`Cold Route API running on http://localhost:${config.port}`);
  const pending = pendingOsmFiles();
  if (pending.length > 0) console.log(`New or changed map files in ${config.osmDir}: ${pending.join(', ')}. Run npm run seed:info to import them.`);
});
