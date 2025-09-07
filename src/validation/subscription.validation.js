import Joi from 'joi';
import mongoose from 'mongoose';

// ✅ Custom ObjectId validator
const objectId = (value, helpers) => {
  if (!mongoose.Types.ObjectId.isValid(value)) {
    return helpers.error('any.invalid');
  }
  return value;
};

// ✅ Feature usage schema (with `limit`)
const featureUsageSchema = Joi.object({
  featureKey: Joi.string()
    .valid(
      'create_project',
      'resume_evaluation',
      'screening_question',
      'edit_question',
      'transcript_analysis',
      'download_profile',
      'interview_scheduling'
    )
    .required(),
  used: Joi.number().min(0).default(0),
  limit: Joi.number().min(0).allow(null).optional(), // ✅ Added limit field (null = unlimited)
});

// ✅ Plan history schema
const planHistorySchema = Joi.object({
  planId: Joi.string().custom(objectId).required(),
  startDate: Joi.date().default(() => new Date()),
});

// ✅ Create Subscription schema
export const createSubscriptionSchema = Joi.object({
  userId: Joi.string().custom(objectId).required(),
  planId: Joi.string().custom(objectId).required(),
  status: Joi.string()
    .valid('active', 'trialing', 'canceled', 'expired')
    .optional(),
  startDate: Joi.date().optional(),
  endDate: Joi.date().optional(),
  cancelAtPeriodEnd: Joi.boolean().optional(),
  stripeSubscriptionId: Joi.string().optional(),
  stripeCustomerId: Joi.string().optional(),
  featureUsages: Joi.array().items(featureUsageSchema).optional(),
  planHistory: Joi.array().items(planHistorySchema).optional(),
});

// ✅ Update Subscription schema
export const updateSubscriptionSchema = Joi.object({
  planId: Joi.string().custom(objectId).optional(),
  status: Joi.string()
    .valid('active', 'trialing', 'canceled', 'expired')
    .optional(),
  endDate: Joi.date().optional(),
  cancelAtPeriodEnd: Joi.boolean().optional(),
  featureUsages: Joi.array().items(featureUsageSchema).optional(),
  planHistory: Joi.array().items(planHistorySchema).optional(),
});
