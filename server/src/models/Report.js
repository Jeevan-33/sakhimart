import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    shop: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reason: { type: String, enum: ['counterfeit', 'inappropriate', 'misleading', 'other'], required: true },
    details: { type: String, trim: true, maxlength: 500 },
    status: { type: String, enum: ['open', 'dismissed', 'actioned'], default: 'open', index: true },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    resolvedAt: Date,
    adminNote: { type: String, trim: true, maxlength: 300 },
  },
  { timestamps: true }
);

// One report per customer per product
reportSchema.index({ reporter: 1, product: 1 }, { unique: true });

export default mongoose.model('Report', reportSchema);