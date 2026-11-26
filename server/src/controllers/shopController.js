import { z } from 'zod';
import Shop from '../models/Shop.js';
import User from '../models/User.js';
import { httpError } from '../utils/httpError.js';
import { startCheck, verifyOtp } from '../services/aadhaar.js';

// ---------- Aadhaar check (sandbox) ----------
export async function startAadhaar(req, res, next) {
  try {
    if (req.user.aadhaarStatus === 'verified') throw httpError(400, 'You are already verified');
    if (req.user.aadhaarStatus === 'review_requested') throw httpError(400, 'Your review request is with the admin');
    const { aadhaar } = z.object({ aadhaar: z.string() }).parse(req.body);
    const { masked } = startCheck(req.user._id, aadhaar.replace(/\s/g, ''));
    res.json({ masked, message: 'OTP sent to the mobile number linked with Aadhaar' });
  } catch (e) {
    next(e);
  }
}

export async function verifyAadhaar(req, res, next) {
  try {
    const { otp } = z.object({ otp: z.string().min(1, 'Enter the OTP') }).parse(req.body);
    const { gender } = verifyOtp(req.user._id, otp);
    const status = gender === 'F' ? 'verified' : 'not_eligible';
    await User.updateOne({ _id: req.user._id }, { aadhaarStatus: status });
    res.json({ status });
  } catch (e) {
    next(e);
  }
}

export async function requestReview(req, res, next) {
  try {
    if (req.user.aadhaarStatus !== 'not_eligible') throw httpError(400, 'Nothing to review');
    await User.updateOne({ _id: req.user._id }, { aadhaarStatus: 'review_requested' });
    res.json({ status: 'review_requested' });
  } catch (e) {
    next(e);
  }
}

// ---------- Shop ----------
const shopSchema = z.object({
  shopName: z.string().min(2, 'Shop name is too short').max(60),
  description: z.string().max(500).optional(),
  category: z.string().optional(),
  logo: z.string().optional(),
});

export async function myShop(req, res, next) {
  try {
    const shop = await Shop.findOne({ owner: req.user._id });
    res.json({ aadhaarStatus: req.user.aadhaarStatus, shop });
  } catch (e) {
    next(e);
  }
}

export async function createShop(req, res, next) {
  try {
    if (req.user.aadhaarStatus !== 'verified') throw httpError(403, 'Aadhaar verification is required to open a shop');
    if (await Shop.findOne({ owner: req.user._id })) throw httpError(409, 'You already have a shop');
    const data = shopSchema.parse(req.body);
    const shop = await Shop.create({ ...data, owner: req.user._id, aadhaarVerified: true });
    res.status(201).json({ shop });
  } catch (e) {
    next(e);
  }
}

export async function updateShop(req, res, next) {
  try {
    const data = shopSchema.partial().parse(req.body);
    const shop = await Shop.findOneAndUpdate({ owner: req.user._id }, data, { new: true });
    if (!shop) throw httpError(404, 'Create your shop first');
    res.json({ shop });
  } catch (e) {
    next(e);
  }
}

export async function publicShops(req, res, next) {
  try {
    const shops = await Shop.find({ approvalStatus: 'approved' }).select('shopName description category logo').sort('shopName');
    res.json({ shops });
  } catch (e) {
    next(e);
  }
}
