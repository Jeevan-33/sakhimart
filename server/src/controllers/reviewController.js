import { z } from 'zod';
import Review from '../models/Review.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import { httpError } from '../utils/httpError.js';

const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.coerce.number().int('Rating must be a whole number').min(1, 'Minimum rating is 1').max(5, 'Maximum rating is 5'),
  comment: z.string().max(500, 'Comment is too long').optional(),
});

// Recalculate the product's average rating and count
async function refreshRating(productId) {
  const [agg] = await Review.aggregate([
    { $match: { product: productId } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Product.updateOne(
    { _id: productId },
    { ratingAvg: agg ? Math.round(agg.avg * 10) / 10 : 0, ratingCount: agg?.count || 0 }
  );
}

export async function createReview(req, res, next) {
  try {
    const { productId, rating, comment } = reviewSchema.parse(req.body);

    const product = await Product.findById(productId);
    if (!product) throw httpError(404, 'Product not found');

    // Only for products this customer has actually received
    const received = await Order.exists({
      customer: req.user._id,
      subOrders: { $elemMatch: { status: 'Delivered', 'items.product': product._id } },
    });
    if (!received) throw httpError(403, 'You can review only products you have received');

    const review = await Review.create({
      product: product._id,
      shop: product.shop,
      customer: req.user._id,
      rating,
      comment,
    });
    await refreshRating(product._id);

    res.status(201).json({ review });
  } catch (e) {
    next(e);
  }
}

// Public: reviews of one product, newest first. ?page=1&limit=20
export async function listProductReviews(req, res, next) {
  try {
    const limit = Math.min(Number(req.query.limit) || 20, 50);
    const page = Math.max(Number(req.query.page) || 1, 1);
    const filter = { product: req.params.id };

    const [reviews, total] = await Promise.all([
      Review.find(filter)
        .sort('-createdAt')
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('customer', 'name'),
      Review.countDocuments(filter),
    ]);
    res.json({ reviews, total, page, pages: Math.ceil(total / limit) });
  } catch (e) {
    next(e);
  }
}

// The signed-in customer's own reviews
export async function myReviews(req, res, next) {
  try {
    const reviews = await Review.find({ customer: req.user._id }).sort('-createdAt').populate('product', 'name images');
    res.json({ reviews });
  } catch (e) {
    next(e);
  }
}