import mongoose from 'mongoose';
import Counter from './Counter.js';

export const STATUSES = ['Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];

const historySchema = new mongoose.Schema(
  {
    status: { type: String, enum: STATUSES, required: true },
    at: { type: Date, default: Date.now },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { _id: false }
);

// Name, image and price are copied from the product at checkout (snapshot)
const itemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    image: String,
    price: { type: Number, required: true, min: 0 },
    qty: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

// One sub-order per seller shop inside a single customer order
const subOrderSchema = new mongoose.Schema({
  shop: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
  shopName: String, // snapshot
  items: { type: [itemSchema], validate: (v) => v.length > 0 },
  subtotal: { type: Number, default: 0 },
  shippingFee: { type: Number, default: 0 }, // free delivery for now
  status: { type: String, enum: STATUSES, default: 'Placed' },
  cancelReason: String,
  history: [historySchema],
});

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, unique: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    address: {
      fullName: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
      line1: { type: String, required: true, trim: true },
      line2: { type: String, trim: true },
      city: { type: String, required: true, trim: true },
      state: { type: String, required: true, trim: true },
      pincode: { type: String, required: true, trim: true },
    },
    paymentMethod: { type: String, enum: ['cod', 'razorpay'], default: 'cod' },
    paymentStatus: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending' },
    subOrders: { type: [subOrderSchema], validate: (v) => v.length > 0 },
    total: { type: Number, default: 0 },
  },
  { timestamps: true }
);

orderSchema.index({ 'subOrders.shop': 1, createdAt: -1 });

// Totals are always calculated on the server, never trusted from the client
orderSchema.pre('validate', function (next) {
  let total = 0;
  for (const so of this.subOrders) {
    so.subtotal = so.items.reduce((sum, i) => sum + i.price * i.qty, 0);
    if (!so.history.length) so.history.push({ status: so.status });
    total += so.subtotal + (so.shippingFee || 0);
  }
  this.total = total;
  next();
});

// SM-1001, SM-1002, ... (atomic, so two orders can never share a number)
orderSchema.statics.nextOrderNumber = async function () {
  const c = await Counter.findOneAndUpdate({ _id: 'order' }, { $inc: { seq: 1 } }, { new: true, upsert: true });
  return `SM-${1000 + c.seq}`;
};

export default mongoose.model('Order', orderSchema);