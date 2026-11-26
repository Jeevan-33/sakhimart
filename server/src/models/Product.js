import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    shop: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: String,
    price: { type: Number, required: true, min: 0 },
    mrp: { type: Number, min: 0 },
    category: { type: String, index: true },
    images: [String],
    stock: { type: Number, required: true, min: 0, default: 0 },
    lowStockLimit: { type: Number, default: 3 },
    isActive: { type: Boolean, default: true },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    moderationHidden: { type: Boolean, default: false }, // hidden by an admin; the seller cannot undo it
  },
  { timestamps: true }
);
productSchema.index({ name: 'text', category: 'text' });

export default mongoose.model('Product', productSchema);
