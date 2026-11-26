import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';
import { connectDB } from './src/config/db.js';
import { UPLOAD_DIR } from './src/config/paths.js';
import authRoutes from './src/routes/auth.js';
import shopRoutes from './src/routes/shops.js';
import adminRoutes from './src/routes/admin.js';
import productRoutes from './src/routes/products.js';
import uploadRoutes from './src/routes/uploads.js';
import demoRoutes from './src/routes/demo.js';
import { initSocket } from './src/socket.js';
import orderRoutes from './src/routes/orders.js';
import reviewRoutes from './src/routes/reviews.js';
import reportRoutes from './src/routes/reports.js';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

const app = express();
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

const isProd = process.env.NODE_ENV === 'production';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  throw new Error('JWT_SECRET is missing or too short (use at least 16 random characters)');
}
if (isProd) app.set('trust proxy', 1); // behind a hosting proxy, so rate limits see real IPs

// 'cross-origin' lets the React app (another port) still load images from /uploads
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: CLIENT_URL }));
app.use(express.json({ limit: '100kb' }));
app.use('/uploads', express.static(UPLOAD_DIR));

const limiter = (limit, message, extra = {}) =>
  rateLimit({ windowMs: 15 * 60 * 1000, limit, standardHeaders: true, legacyHeaders: false, message: { message }, ...extra });

// Generous in development, strict in production
app.use('/api', limiter(isProd ? 300 : 3000, 'Too many requests, please slow down'));
app.use('/api/auth/login', limiter(isProd ? 10 : 200, 'Too many sign-in attempts, try again in 15 minutes', { skipSuccessfulRequests: true }));
app.use('/api/auth/register', limiter(isProd ? 10 : 200, 'Too many sign-ups from this network, try again later'));

app.get('/api/health', (req, res) => res.json({ ok: true, name: 'SakhiMart API' }));
app.use('/api/auth', authRoutes);
app.use('/api/shops', shopRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api', demoRoutes);

// Central error handler
app.use((err, req, res, next) => {
  if (err.name === 'ZodError') return res.status(400).json({ message: err.issues.map((i) => i.message).join(', ') });
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ message: 'Image must be under 2 MB' });
  if (err.name === 'CastError') return res.status(400).json({ message: 'Invalid id' });
  if (err.name === 'ValidationError') return res.status(400).json({ message: Object.values(err.errors).map((e) => e.message).join(', ') });
  if (err.code === 11000) return res.status(409).json({ message: 'Already exists' });
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ message: err.status ? err.message : 'Server error' });
});

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: CLIENT_URL } });
initSocket(io);
app.set('io', io);

await connectDB();
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`SakhiMart API running on port ${PORT}`));
