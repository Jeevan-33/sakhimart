import mongoose from 'mongoose';

const shopSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    shopName: { type: String, required: true, trim: true },
    description: String,
    category: String,
    logo: String,
    // Set true only after the Aadhaar check (prototype uses a mock service). The Aadhaar number is never stored.
    aadhaarVerified: { type: Boolean, default: false },
    approvalStatus: { type: String, enum: ['pending', 'approved', 'rejected', 'suspended'], default: 'pending' },
  },
  { timestamps: true }
);

export default mongoose.model('Shop', shopSchema);
