import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    phone: { type: String, trim: true },
    role: { type: String, enum: ['customer', 'seller', 'admin'], default: 'customer' },
    // Result of the Aadhaar check for sellers. The Aadhaar number itself is never stored.
    aadhaarStatus: { type: String, enum: ['none', 'verified', 'not_eligible', 'review_requested'], default: 'none' },
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
