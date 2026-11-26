import { z } from 'zod';
import Shop from '../models/Shop.js';
import User from '../models/User.js';
import Product from '../models/Product.js';
import { httpError } from '../utils/httpError.js';
import Order, { STATUSES } from '../models/Order.js';

// Sub-orders that count as real sales (cancelled ones don't)
const liveSubOrders = [{ $unwind: '$subOrders' }, { $match: { 'subOrders.status': { $ne: 'Cancelled' } } }];

export async function summary(req, res, next) {
  try {
    const [pendingShops, activeShops, reviewRequests, products, totalOrders, customers, rev] = await Promise.all([
      Shop.countDocuments({ approvalStatus: 'pending' }),
      Shop.countDocuments({ approvalStatus: 'approved' }),
      User.countDocuments({ aadhaarStatus: 'review_requested' }),
      Product.countDocuments(),
      Order.countDocuments(),
      User.countDocuments({ role: 'customer' }),
      Order.aggregate([...liveSubOrders, { $group: { _id: null, revenue: { $sum: '$subOrders.subtotal' } } }]),
    ]);
    res.json({ pendingShops, activeShops, reviewRequests, products, totalOrders, customers, revenue: rev[0]?.revenue || 0 });
  } catch (e) {
    next(e);
  }
}

export async function listShops(req, res, next) {
  try {
    const filter = req.query.status ? { approvalStatus: req.query.status } : {};
    const shops = await Shop.find(filter).populate('owner', 'name email phone aadhaarStatus').sort('-createdAt');
    res.json({ shops });
  } catch (e) {
    next(e);
  }
}

export async function setShopStatus(req, res, next) {
  try {
    const { status } = z.object({ status: z.enum(['pending', 'approved', 'rejected', 'suspended']) }).parse(req.body);
    const shop = await Shop.findByIdAndUpdate(req.params.id, { approvalStatus: status }, { new: true });
    if (!shop) throw httpError(404, 'Shop not found');
    res.json({ shop });
  } catch (e) {
    next(e);
  }
}

export async function listAadhaarReviews(req, res, next) {
  try {
    const users = await User.find({ aadhaarStatus: 'review_requested' }).select('name email phone createdAt').sort('createdAt');
    res.json({ users });
  } catch (e) {
    next(e);
  }
}

export async function decideAadhaar(req, res, next) {
  try {
    const { decision } = z.object({ decision: z.enum(['verified', 'not_eligible']) }).parse(req.body);
    const user = await User.findOneAndUpdate({ _id: req.params.id, role: 'seller' }, { aadhaarStatus: decision }, { new: true });
    if (!user) throw httpError(404, 'Seller not found');
    res.json({ id: user._id, aadhaarStatus: user.aadhaarStatus });
  } catch (e) {
    next(e);
  }
}

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// All orders, newest first. Optional: ?status=Shipped  ?q=SM-10  ?page=1  ?limit=50
export async function listOrders(req, res, next) {
  try {
    const { status, q } = req.query;
    const filter = {};
    if (status) {
      if (!STATUSES.includes(status)) throw httpError(400, 'Unknown status');
      filter['subOrders.status'] = status;
    }
    if (q) filter.orderNumber = new RegExp(escapeRegex(String(q)), 'i');

    const limit = Math.min(Number(req.query.limit) || 50, 100);
    const page = Math.max(Number(req.query.page) || 1, 1);

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .sort('-createdAt')
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('customer', 'name email'),
      Order.countDocuments(filter),
    ]);
    res.json({ orders, total, page, pages: Math.ceil(total / limit) });
  } catch (e) {
    next(e);
  }
}

// Sales last 7 days, top shops, top products
export async function reports(req, res, next) {
  try {
    const since = new Date(Date.now() - 8 * 86400000); // a little wider than 7 days; the list below keeps exactly 7
    const [daily, topShops, topProducts] = await Promise.all([
      Order.aggregate([
        { $match: { createdAt: { $gte: since } } },
        ...liveSubOrders,
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Kolkata' } },
            sales: { $sum: '$subOrders.subtotal' },
            orders: { $sum: 1 },
          },
        },
      ]),
      Order.aggregate([
        ...liveSubOrders,
        { $group: { _id: '$subOrders.shop', shopName: { $first: '$subOrders.shopName' }, sales: { $sum: '$subOrders.subtotal' }, orders: { $sum: 1 } } },
        { $sort: { sales: -1 } },
        { $limit: 5 },
      ]),
      Order.aggregate([
        ...liveSubOrders,
        { $unwind: '$subOrders.items' },
        {
          $group: {
            _id: '$subOrders.items.product',
            name: { $first: '$subOrders.items.name' },
            unitsSold: { $sum: '$subOrders.items.qty' },
            sales: { $sum: { $multiply: ['$subOrders.items.price', '$subOrders.items.qty'] } },
          },
        },
        { $sort: { unitsSold: -1 } },
        { $limit: 5 },
      ]),
    ]);

    // Exactly 7 days, with zeros for days that had no sales (so a chart has 7 bars)
    const byDay = new Map(daily.map((d) => [d._id, d]));
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(Date.now() - i * 86400000).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
      last7Days.push({ date, sales: byDay.get(date)?.sales || 0, orders: byDay.get(date)?.orders || 0 });
    }

    res.json({ last7Days, topShops, topProducts });
  } catch (e) {
    next(e);
  }
}