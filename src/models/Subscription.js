// models/Subscription.js
import mongoose from 'mongoose';

const FeatureUsageSchema = new mongoose.Schema(
  {
    featureKey: {
      type: String,
      required: true,
      enum: [
        'create_project',
        'resume_evaluation',
        'screening_question',
        'edit_question',
        'transcript_analysis',
        'download_profile',
        'interview_scheduling',
      ],
    },
    used: { type: Number, default: 0 }, // tracks how much was used
    limit: { type: Number, default: null }, // optional limit for that feature (null = unlimited)
  },
  { _id: false }
);

const PlanHistoryItemSchema = new mongoose.Schema(
  {
    planId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Plan',
      required: true,
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date, default: null }, // when plan period ended

    // New fields to track how plan period ended
    status: {
      type: String,
      enum: [
        'expired',
        'canceled',
        'admin_canceled',
        'renewed',
        'paused',
        'other',
      ],
      default: 'expired',
    },
    reason: {
      type: String,
      default: null, // optional free text for extra context
    },

    featureUsages: { type: [FeatureUsageSchema], default: [] },
  },
  { _id: false }
);

const SubscriptionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    planId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Plan',
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'trialing', 'canceled', 'expired'],
      default: 'active',
    },
    startDate: { type: Date, default: Date.now },
    endDate: { type: Date, default: null }, // when subscription ended or canceled
    cancelAtPeriodEnd: { type: Boolean, default: false },
    stripeSubscriptionId: { type: String, default: null, index: true },
    stripeCustomerId: { type: String, default: null },

    featureUsages: { type: [FeatureUsageSchema], default: [] },

    planHistory: { type: [PlanHistoryItemSchema], default: [] },

    // New fields for renewal tracking:
    renewalCount: { type: Number, default: 0 }, // how many times renewed
    lastRenewalDate: { type: Date, default: null }, // when last renewed
    nextRenewalDate: { type: Date, default: null }, // optional: when next renewal expected

    // Optional trial end date if you want explicit trial duration
    trialEndDate: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.models.Subscription ||
  mongoose.model('Subscription', SubscriptionSchema);
