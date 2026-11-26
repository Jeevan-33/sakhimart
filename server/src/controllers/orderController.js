import mongoose from 'mongoose';
import { z } from 'zod';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Shop from '../models/Shop.js';
import { httpError } from '../utils/httpError.js';
import { emitStock, emitToUser } from '../utils/realtime.js';

const checkoutSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        qty: z.coerce.number().int('Quantity must be a whole number').min(1).max(20, 'Max 20 per item'),
      })
    )
    .min(1, 'Your cart is empty')
    .max(30, 'Too many items in one order'),
  address: z.object({
    fullName: z.string().min(2, 'Enter the full name'),
    phone: z.string().regex(/^\d{10}$/, 'Phone must be 10 digits'),
    line1: z.string().min(3, 'Enter the address'),
    line2: z.string().optional(),
    city: z.string().min(2, 'Enter the city'),
    state: z.string().min(2, 'Enter the state'),
    pincode: z.string().regex(/^\d{6}$/, 'PIN code must be 6 digits'),
  }),
  paymentMethod: z.enum(['cod']).default('cod'), // 'razorpay' is added in Phase 8
});

export async function placeOrder(req, res, next) {
  const taken = []; // stock already taken, put back if anything fails
  try {
    const data = checkoutSchema.parse(req.body);

    // Same product listed twice? Add the quantities together.
    const qtyById = new Map();
    for (const { productId, qty } of data.items) {
      qtyById.set(productId, (qtyById.get(productId) || 0) + qty);
    }

    const products = await Product.find({ _id: { $in: [...qtyById.keys()] } });
    if (products.length !== qtyById.size) throw httpError(404, 'Some items in your cart are no longer available');

    const shops = await Shop.find({ _id: { $in: products.map((p) => p.shop) } });
    const shopById = new Map(shops.map((s) => [String(s._id), s]));

    // 1. Check everything first and group the items by shop (nothing is changed yet)
    const groups = new Map(); // shopId -> sub-order being built
    for (const p of products) {
      const shop = shopById.get(String(p.shop));
      if (!p.isActive || !shop || shop.approvalStatus !== 'approved') {
        throw httpError(400, `"${p.name}" is no longer available`);
      }
      const key = String(shop._id);
      if (!groups.has(key)) {
        groups.set(key, {
          shop: shop._id,
          shopName: shop.shopName,
          items: [],
          history: [{ status: 'Placed', by: req.user._id }],
        });
      }
      // Name, image and price are copied now (snapshot)
      groups.get(key).items.push({
        product: p._id,
        name: p.name,
        image: p.images?.[0],
        price: p.price,
        qty: qtyById.get(String(p._id)),
      });
    }

    // 2. Take the stock. Atomic: only decrements if enough is left, so it can never go negative.
    for (const p of products) {
      const qty = qtyById.get(String(p._id));
      const r = await Product.updateOne(
        { _id: p._id, isActive: true, stock: { $gte: qty } },
        { $inc: { stock: -qty } }
      );
      if (r.modifiedCount !== 1) throw httpError(409, `Not enough stock for "${p.name}"`);
      taken.push({ id: p._id, qty });
    }

    // 3. Create the order
    const orderNumber = await Order.nextOrderNumber();
    const order = await Order.create({
      orderNumber,
      customer: req.user._id,
      address: data.address,
      paymentMethod: data.paymentMethod,
      subOrders: [...groups.values()],
    });

    res.status(201).json({ order });
        // Live updates (after the response is sent, so they never slow checkout)
    const fresh = await Product.find({ _id: { $in: taken.map((t) => t.id) } }).select('stock');
    fresh.forEach((p) => emitStock(req, p._id, p.stock));
    for (const sub of order.subOrders) {
      const shop = shopById.get(String(sub.shop));
      if (shop) emitToUser(req, shop.owner, 'order:new', { orderId: order._id, orderNumber: order.orderNumber });
    }
  } catch (e) {
    // Put back any stock we already took
    await Promise.allSettled(taken.map((t) => Product.updateOne({ _id: t.id }, { $inc: { stock: t.qty } })));
    next(e);
  }
}

export async function myOrders(req, res, next) {
  try {
    const orders = await Order.find({ customer: req.user._id }).sort('-createdAt');
    res.json({ orders });
  } catch (e) {
    next(e);
  }
}

export async function getOrder(req, res, next) {
  try {
    const order = await Order.findOne({ _id: req.params.id, customer: req.user._id });
    if (!order) throw httpError(404, 'Order not found');
    res.json({ order });
  } catch (e) {
    next(e);
  }
}

// ---------- Seller side ----------

// Which status can follow which
const NEXT_STATUS = { Placed: 'Confirmed', Confirmed: 'Packed', Packed: 'Shipped', Shipped: 'Delivered' };

const statusSchema = z.object({
  status: z.enum(['Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled']),
  reason: z.string().max(200).optional(),
});

async function sellerShop(user) {
  const shop = await Shop.findOne({ owner: user._id });
  if (!shop) throw httpError(404, 'You have not created a shop yet');
  return shop;
}

// The seller's own sub-orders, newest first
export async function sellerOrders(req, res, next) {
  try {
    const shop = await sellerShop(req.user);
    const orders = await Order.find({ 'subOrders.shop': shop._id }).sort('-createdAt').populate('customer', 'name phone');

    const rows = orders.map((o) => {
      const sub = o.subOrders.find((s) => String(s.shop) === String(shop._id));
      return {
        orderId: o._id,
        orderNumber: o.orderNumber,
        placedAt: o.createdAt,
        customerName: o.customer?.name,
        address: o.address,
        paymentMethod: o.paymentMethod,
        subOrder: sub,
      };
    });
    res.json({ orders: rows });
  } catch (e) {
    next(e);
  }
}

export async function updateSubOrderStatus(req, res, next) {
  try {
    const { status, reason } = statusSchema.parse(req.body);
    const shop = await sellerShop(req.user);

    const order = await Order.findById(req.params.orderId);
    const sub = order?.subOrders.id(req.params.subId);
    if (!sub || String(sub.shop) !== String(shop._id)) throw httpError(404, 'Order not found');

    if (status === 'Cancelled') {
      if (!['Placed', 'Confirmed'].includes(sub.status)) {
        throw httpError(400, `A ${sub.status.toLowerCase()} order can no longer be cancelled`);
      }
      // Put the stock back
      await Promise.all(sub.items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.qty } })));
      sub.cancelReason = reason || 'Cancelled by seller';
    } else if (NEXT_STATUS[sub.status] !== status) {
      throw httpError(400, `Cannot move from ${sub.status} to ${status}`);
    }

    sub.status = status;
    sub.history.push({ status, by: req.user._id });
    await order.save();

    res.json({ orderId: order._id, subOrder: sub });
        // Live updates
    emitToUser(req, order.customer, 'order:updated', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      subOrderId: sub._id,
      shop: sub.shop,
      status: sub.status,
      history: sub.history,
    });
    if (status === 'Cancelled') {
      const fresh = await Product.find({ _id: { $in: sub.items.map((i) => i.product) } }).select('stock');
      fresh.forEach((p) => emitStock(req, p._id, p.stock));
    }

    res.json({ orderId: order._id, subOrder: sub });
  } catch (e) {
    next(e);
  }
}

// Numbers for the seller dashboard
export async function sellerSummary(req, res, next) {
  try {
    const shop = await sellerShop(req.user);
    const since = new Date(Date.now() - 8 * 86400000); // a little wider than 7 days; the list below keeps exactly 7

    const [newOrders, products, lowStock, daily] = await Promise.all([
      Order.countDocuments({ subOrders: { $elemMatch: { shop: shop._id, status: 'Placed' } } }),
      Product.countDocuments({ shop: shop._id }),
      Product.find({ shop: shop._id, isActive: true, $expr: { $lte: ['$stock', '$lowStockLimit'] } })
        .select('name stock lowStockLimit')
        .sort('stock')
        .limit(10),
      Order.aggregate([
        { $match: { createdAt: { $gte: since }, 'subOrders.shop': shop._id } },
        { $unwind: '$subOrders' },
        { $match: { 'subOrders.shop': shop._id, 'subOrders.status': { $ne: 'Cancelled' } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Kolkata' } },
            sales: { $sum: '$subOrders.subtotal' },
            orders: { $sum: 1 },
          },
        },
      ]),
    ]);

    // Exactly 7 days, with zeros for days without sales (so a chart has 7 bars)
    const byDay = new Map(daily.map((d) => [d._id, d]));
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(Date.now() - i * 86400000).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
      last7Days.push({ date, sales: byDay.get(date)?.sales || 0, orders: byDay.get(date)?.orders || 0 });
    }

    res.json({
      newOrders,
      products,
      lowStockCount: lowStock.length,
      salesLast7Days: last7Days.reduce((sum, d) => sum + d.sales, 0),
      last7Days,
      lowStock,
    });
  } catch (e) {
    next(e);
  }
}