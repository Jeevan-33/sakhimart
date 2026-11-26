import { z } from 'zod';
import Product from '../models/Product.js';
import Shop from '../models/Shop.js';
import { httpError } from '../utils/httpError.js';
import { emitStock } from '../utils/realtime.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const productSchema = z.object({
  name: z.string().min(2, 'Product name is too short').max(80),
  description: z.string().max(1000).optional(),
  category: z.string().optional(),
  price: z.coerce.number().min(0, 'Price cannot be negative'),
  mrp: z.coerce.number().min(0).optional(),
  stock: z.coerce.number().int('Stock must be a whole number').min(0, 'Stock cannot be negative'),
  lowStockLimit: z.coerce.number().int().min(0).optional(),
  images: z.array(z.string()).max(4).optional(),
  isActive: z.boolean().optional(),
});

async function myApprovedShop(user) {
  const shop = await Shop.findOne({ owner: user._id });
  if (!shop) throw httpError(403, 'Create your shop first');
  if (shop.approvalStatus !== 'approved') throw httpError(403, 'Your shop is not approved yet');
  return shop;
}

async function ownedProduct(user, id) {
  const shop = await myApprovedShop(user);
  const product = await Product.findById(id);
  if (!product || String(product.shop) !== String(shop._id)) throw httpError(404, 'Product not found');
  return product;
}

// ---------- Public (storefront) ----------
export async function listProducts(req, res, next) {
  try {
    const { search, category, shop, sort } = req.query;
    const shopIds = await Shop.find({ approvalStatus: 'approved' }).distinct('_id');
    const q = { shop: { $in: shopIds }, isActive: true };
    if (shop) q.shop = shopIds.some((i) => String(i) === shop) ? shop : { $in: [] };
    if (category) q.category = String(category);
    if (search) q.name = { $regex: escapeRegex(String(search)), $options: 'i' };
    const order = { price_asc: 'price', price_desc: '-price' }[sort] || '-createdAt';
    const products = await Product.find(q).populate('shop', 'shopName').sort(order).limit(60);
    res.json({ products });
  } catch (e) {
    next(e);
  }
}

export async function getProduct(req, res, next) {
  try {
    const product = await Product.findOne({ _id: req.params.id, isActive: true }).populate('shop', 'shopName approvalStatus');
    if (!product || product.shop.approvalStatus !== 'approved') throw httpError(404, 'Product not found');
    res.json({ product });
  } catch (e) {
    next(e);
  }
}

// ---------- Seller ----------
export async function myProducts(req, res, next) {
  try {
    const shop = await Shop.findOne({ owner: req.user._id });
    const products = shop ? await Product.find({ shop: shop._id }).sort('-createdAt') : [];
    res.json({ products });
  } catch (e) {
    next(e);
  }
}

export async function createProduct(req, res, next) {
  try {
    const shop = await myApprovedShop(req.user);
    const data = productSchema.parse(req.body);
    if (data.mrp === undefined) data.mrp = data.price;
    if (data.mrp < data.price) throw httpError(400, 'MRP cannot be less than the selling price');
    const product = await Product.create({ ...data, shop: shop._id });
    res.status(201).json({ product });
  } catch (e) {
    next(e);
  }
}

export async function updateProduct(req, res, next) {
  try {
    const product = await ownedProduct(req.user, req.params.id);
    const data = productSchema.partial().parse(req.body);
      if (product.moderationHidden && data.isActive) throw httpError(403, 'An admin has hidden this product');
    const price = data.price ?? product.price;
    const mrp = data.mrp ?? product.mrp ?? price;
    if (mrp < price) throw httpError(400, 'MRP cannot be less than the selling price');
    Object.assign(product, data);
    await product.save();
    emitStock(req, product._id, product.stock);
    res.json({ product });
  } catch (e) {
    next(e);
  }
}

export async function deleteProduct(req, res, next) {
  try {
    const product = await ownedProduct(req.user, req.params.id);
    await product.deleteOne();
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
}
