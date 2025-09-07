import Stripe from 'stripe';
import Plan from '../models/admin/Plan.js';
import Subscription from '../models/Subscription.js';

import { userModel } from '../models/user.js';
import process from 'process';
import {
  processFreePlanSubscription,
  processPaidPlanSubscription,
} from '../services/paymentService.js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// not working now
export const startFreeTrial = async (req, res) => {
  try {
    const userId = req.user.id;
    const { planId } = req.body;

    if (!planId) {
      return res.status(400).json({ message: 'Plan ID is required' });
    }

    // Check user
    const user = await userModel.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Check plan is free
    const plan = await Plan.findOne({ _id: planId, isFree: true });
    if (!plan) {
      return res.status(404).json({ message: 'Free plan not found' });
    }

    // Check if user already has active subscription
    const existingSub = await Subscription.findOne({
      userId,
      status: 'active',
    });
    if (existingSub) {
      return res
        .status(400)
        .json({ message: 'User already has an active subscription' });
    }

    // Check if free trial plan already used
    const anyPreviousTrial = await Subscription.findOne({
      userId,
      'planHistory.planId': planId,
    });

    if (anyPreviousTrial) {
      return res.status(400).json({ message: 'Free trial already used' });
    }

    // Prepare feature usage from plan
    const featureUsages = plan.features.map((f) => ({
      featureKey: f.featureKey,
      used: 0,
      limit: f.limit ?? null,
    }));

    // Create new subscription
    const trialSub = new Subscription({
      userId,
      planId,
      status: 'active',
      startDate: new Date(),
      featureUsages,
      planHistory: [],
    });

    await trialSub.save();
    // ✅ Update user's planId
    await userModel.findByIdAndUpdate(userId, { planId });

    return res.status(200).json({
      message: 'Free trial started successfully',
      subscription: trialSub,
    });
  } catch (err) {
    console.error('startFreeTrial error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};

// for subscription
export const createCheckoutSession = async (req, res) => {
  try {
    const userId = req.user.id;
    const { planId, email } = req.body;

    if (!planId || !email) {
      return res
        .status(400)
        .json({ message: 'Plan ID and email are required' });
    }

    const activeSub = await Subscription.findOne({ userId, status: 'active' });

    const plan = await Plan.findById(planId);
    if (!plan) return res.status(404).json({ message: 'Plan not found' });

    if (plan.isFree) {
      const subscription = await processFreePlanSubscription(
        userId,
        email,
        plan,
        activeSub
      );
      return res.status(200).json({
        message: 'Free plan started successfully',
        isFreeTrial: true,
        subscription,
      });
    }

    // Paid plan flow
    const sessionId = await processPaidPlanSubscription(
      userId,
      email,
      plan,
      activeSub
    );

    return res.status(200).json({ sessionId });
  } catch (err) {
    console.error('createCheckoutSession error:', err);
    return res
      .status(err.statusCode || 500)
      .json({ message: err.message || 'Server error' });
  }
};

export const cancelUserSubscription = async (req, res) => {
  try {
    const userId = req.user.id;

    const subscription = await Subscription.findOne({
      userId,
      status: 'active',
    });
    if (!subscription || !subscription.stripeSubscriptionId) {
      return res.status(404).json({ error: 'No active subscription found' });
    }

    // Cancel at period end
    const stripeSub = await stripe.subscriptions.update(
      subscription.stripeSubscriptionId,
      {
        cancel_at_period_end: true,
      }
    );

    subscription.cancelAtPeriodEnd = true;
    await subscription.save();

    return res.status(200).json({
      message: 'Subscription will cancel at end of billing period',
      cancelAt: new Date(stripeSub.current_period_end * 1000),
    });
  } catch (err) {
    console.error('Cancel subscription error:', err);
    return res.status(500).json({ error: 'Failed to cancel subscription' });
  }
};

// POST /api/user/stripe-portal
export const createStripePortal = async (req, res) => {
  try {
    const userId = req.user.id;
    await userModel.findById(userId);
    const subscription = await Subscription.findOne({ userId });

    if (!subscription?.stripeCustomerId) {
      return res.status(400).json({ error: 'No Stripe customer linked' });
    }

    const session = await stripe.billingPortal.sessions.create({
      customer: subscription.stripeCustomerId,
      return_url: `${process.env.CLIENT_URL}/subscription/settings`,
    });

    return res.status(200).json({ url: session.url });
  } catch (err) {
    console.error('Create Stripe portal error:', err);
    res.status(500).json({ error: 'Failed to create Stripe portal session' });
  }
};
