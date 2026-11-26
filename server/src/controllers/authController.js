import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import User from '../models/User.js';

const sign = (u) => jwt.sign({ id: u._id, role: u.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
const pub = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role, aadhaarStatus: u.aadhaarStatus });

const registerSchema = z.object({
  name: z.string().min(2, 'Name is too short'),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(6, 'Password needs at least 6 characters'),
  phone: z.string().optional(),
  role: z.enum(['customer', 'seller']).default('customer'), // admin accounts are never created by sign-up
});

const loginSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Enter your password'),
  role: z.enum(['customer', 'seller', 'admin']),
});

export async function register(req, res, next) {
  try {
    const data = registerSchema.parse(req.body);
    const email = data.email.toLowerCase();
    if (await User.findOne({ email })) return res.status(409).json({ message: 'Email already registered' });
    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = await User.create({ ...data, email, passwordHash });
    res.status(201).json({ token: sign(user), user: pub(user) });
  } catch (e) {
    next(e);
  }
}

// Three separate logins: the page sends the role, and the server checks that it matches the account
export async function login(req, res, next) {
  try {
    const { email, password, role } = loginSchema.parse(req.body);
    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
    const ok = user && (await bcrypt.compare(password, user.passwordHash));
    if (!ok) return res.status(401).json({ message: 'Wrong email or password' });
    if (user.role !== role) return res.status(403).json({ message: `This account is not a ${role} account` });
    res.json({ token: sign(user), user: pub(user) });
  } catch (e) {
    next(e);
  }
}

export const me = (req, res) => res.json({ user: pub(req.user) });
