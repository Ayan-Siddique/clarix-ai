import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import logger from './utils/logger.js';
import path from "path";
import { fileURLToPath } from "url";


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ─── Register Mongoose models ─────────────────────────────────────────────────
import './models/User.model.js';
import './models/Chat.model.js';
import './models/Message.model.js';
import './models/File.model.js';

// ─── Error middleware ─────────────────────────────────────────────────────────
import { notFoundHandler, errorHandler } from './middlewares/error.middleware.js';

const app = express();

// ─── Security middleware ───────────────────────────────────────────────────────
app.use(helmet());

app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  })
);

// Global rate limiter — 100 requests per 15 minutes per IP
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later.' },
});
app.use(globalLimiter);

// ─── Body parsers ─────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// ─── Static files ─────────────────────────────────────────────────────────────
app.use("/uploads", express.static(path.resolve("uploads")));

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.status(200).json({ success: true, message: 'Clarix AI backend is running.' });
});

// ─── API routes  ────────────────────────────────
import routes from './routes/index.js';
app.use('/api', routes);

// ─── Error handlers — MUST be last ───────────────────────────────────────────
app.use(notFoundHandler);
app.use(errorHandler);

logger.info('Express app configured');

export default app;