import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'User',
    },
    subscriptionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subscription',
      required: false,
    },
    planId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Plan',
      required: true,
    },
    planDetails: {
      name: { type: String, required: true },
      price: { type: Number, required: true },
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'succeeded', 'failed', 'canceled'],
      default: 'pending',
    },
    paymentType: {
      type: String,
      enum: ['stripe', 'free', 'manual'],
      default: 'stripe',
    },
    amount: { type: Number, required: true }, // can be 0 for free plans
    stripePaymentIntentId: {
      type: String,
      default: null, // nullable for free/manual payments
    },
    email: {
      type: String,
    },
  },
  { timestamps: true }
);

export default mongoose.models.Payment ||
  mongoose.model('Payment', paymentSchema);
