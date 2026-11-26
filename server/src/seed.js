import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from './models/User.js';

// Creates the admin account from .env (run once: npm run seed)
await mongoose.connect(process.env.MONGO_URI);
const email = (process.env.ADMIN_EMAIL || 'admin@sakhimart.com').toLowerCase();
if (await User.findOne({ email })) {
  console.log('Admin already exists:', email);
} else {
  const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'ChangeMe123', 10);
  await User.create({ name: 'SakhiMart Admin', email, passwordHash, role: 'admin' });
  console.log('Admin created:', email);
}
await mongoose.disconnect();
