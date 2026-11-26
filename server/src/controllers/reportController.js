import { z } from 'zod';
import Report from '../models/Report.js';
import Product from '../models/Product.js';
import { httpError } from '../utils/httpError.js';

const reportSchema = z.object({
  productId: z.string().min(1),
  reason: z.enum(['counterfeit', 'inappropriate', 'misleading', 'other']),
  details: z.string().max(500, 'Details are too long').optional(),
});

const resolveSchema = z.object({
  action: z.enum(['dismiss', 'hide_product']),
  note: z.string().max(300).optional(),
});

// ---------- Customer ----------
export async function createReport(req, res, next) {
  try {
    const { productId, reason, details } = reportSchema.parse(req.body);
    const product = await Product.findById(productId);
    if (!product) throw httpError(404, 'Product not found');

    const report = await Report.create({
      product: product._id,
      shop: product.shop,
      reporter: req.user._id,
      reason,
      details,
    });
    res.status(201).json({ report });
  } catch (e) {
    next(e);
  }
}

// ---------- Admin ----------
// ?status=open (default) | dismissed | actioned | all
export async function listReports(req, res, next) {
  try {
    const status = String(req.query.status || 'open');
    const filter = status === 'all' ? {} : { status };
    const reports = await Report.find(filter)
      .sort('-createdAt')
      .limit(100)
      .populate('product', 'name images isActive moderationHidden')
      .populate('shop', 'shopName')
      .populate('reporter', 'name email');
    res.json({ reports });
  } catch (e) {
    next(e);
  }
}

export async function resolveReport(req, res, next) {
  try {
    const { action, note } = resolveSchema.parse(req.body);
    const report = await Report.findOne({ _id: req.params.id, status: 'open' });
    if (!report) throw httpError(404, 'Open report not found');

    const resolved = { resolvedBy: req.user._id, resolvedAt: new Date(), adminNote: note };

    if (action === 'hide_product') {
      await Product.updateOne({ _id: report.product }, { isActive: false, moderationHidden: true });
      // Every other open report about the same product is settled too
      await Report.updateMany({ product: report.product, status: 'open' }, { status: 'actioned', ...resolved });
    } else {
      report.set({ status: 'dismissed', ...resolved });
      await report.save();
    }

    res.json({ report: await Report.findById(report._id) });
  } catch (e) {
    next(e);
  }
}

// Admin undoes a hide
export async function restoreProduct(req, res, next) {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { isActive: true, moderationHidden: false },
      { new: true }
    );
    if (!product) throw httpError(404, 'Product not found');
    res.json({ product });
  } catch (e) {
    next(e);
  }
}