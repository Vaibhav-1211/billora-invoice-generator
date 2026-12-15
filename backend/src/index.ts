import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import authRoutes from './routes/authRoutes';
import itemRoutes from './routes/itemRoutes';
import invoiceRoutes from './routes/invoiceRoutes';
import { requireAuth } from './middleware/authMiddleware';

dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';

function validateProductionConfig(): string | undefined {
  if (!isProduction) {
    return undefined;
  }

  const appPassword = process.env.APP_PASSWORD;
  const authSecret = process.env.AUTH_SECRET;
  const corsOrigin = process.env.CORS_ORIGIN?.trim();

  if (!appPassword) {
    console.error('Fatal: APP_PASSWORD must be set in production.');
    process.exit(1);
  }
  if (!authSecret || authSecret.length < 32) {
    console.error('Fatal: AUTH_SECRET must be set and at least 32 characters in production.');
    process.exit(1);
  }
  if (!corsOrigin) {
    console.error('Fatal: CORS_ORIGIN must be set in production.');
    process.exit(1);
  }

  return corsOrigin.replace(/\/+$/, '');
}

const allowedOrigin = validateProductionConfig();

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/billora_invoices';

if (isProduction) {
  app.set('trust proxy', 1);
}

// Strict CORS in production; permissive in development
if (isProduction && allowedOrigin) {
  app.use((req, res, next) => {
    const requestOrigin = req.headers.origin;
    if (requestOrigin && requestOrigin !== allowedOrigin) {
      res.status(403).json({ error: 'Origin not allowed by CORS' });
      return;
    }
    next();
  });

  app.use(
    cors({
      origin: allowedOrigin,
      allowedHeaders: ['Content-Type', 'Authorization'],
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    })
  );
} else {
  app.use(cors());
}

app.use(express.json());

// Unauthenticated health checks
app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/', (_req, res) => {
  res.json({ message: 'BILLORA API running' });
});

// Protect every /api route except /api/auth/login
app.use('/api', requireAuth);
app.use('/api/auth', authRoutes);
app.use('/api/items', itemRoutes);
app.use('/api/invoices', invoiceRoutes);

// Connect to MongoDB and start server
mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log('MongoDB Connected');
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });

export default app;
