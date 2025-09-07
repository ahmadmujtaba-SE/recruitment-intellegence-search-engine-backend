// models/Plan.js
import mongoose from 'mongoose';

const PlanFeatureSchema = new mongoose.Schema(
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
    enabled: { type: Boolean, default: false },
    limit: { type: Number, default: null }, // null = unlimited
  },
  { _id: false }
);

const PlanSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: { type: String },
    priceType: { type: String, enum: ['monthly', 'yearly'], required: true },
    stripeProductId: { type: String }, // optional, only for paid plans
    stripePriceId: { type: String }, // optional, only for paid plans
    price: { type: Number, required: true },
    isPublic: { type: Boolean, default: true },
    isArchived: { type: Boolean, default: false },
    isFree: { type: Boolean, default: false },
    dayLimit: { type: Number, required: true, min: 1 },
    features: { type: [PlanFeatureSchema], default: [] },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AdminUser',
      required: true,
    },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminUser' },
  },
  { timestamps: true }
);

export default mongoose.models.Plan || mongoose.model('Plan', PlanSchema);
