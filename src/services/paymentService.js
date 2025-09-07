import Stripe from 'stripe';
import Payment from '../models/Payment.js';
import { userModel } from '../models/user.js';
import process from 'process';
import Subscription from '../models/Subscription.js';

const stripeClient = new Stripe(process.env.STRIPE_SECRET_KEY);

export async function processFreePlanSubscription(
  userId,
  email,
  plan,
  activeSub
) {
  // Prevent free plan reuse: check user ever used this free plan before
  const usedFreePlan = await Subscription.findOne({
    userId,
    $or: [{ planId: plan._id }, { 'planHistory.planId': plan._id }],
  });
  if (usedFreePlan) {
    const error = new Error('Free plan already used');
    error.statusCode = 400;
    throw error;
  }

  // Archive existing active subscription if any
  if (activeSub) {
    activeSub.planHistory.push({
      planId: activeSub.planId,
      startDate: activeSub.startDate,
      endDate: new Date(),
      featureUsages: activeSub.featureUsages,
      status: 'canceled',
      reason: 'Replaced by free plan',
    });
    activeSub.status = 'canceled';
    activeSub.endDate = new Date();
    activeSub.featureUsages = [];
    await activeSub.save();
  }

  // Prepare feature usages
  const featureUsages = plan.features.map((f) => ({
    featureKey: f.featureKey,
    used: 0,
    limit: f.limit ?? null,
  }));

  // Set subscription period based on dayLimit
  const startDate = new Date();
  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + plan.dayLimit);

  // Create or update subscription record for free plan
  let subscription = await Subscription.findOne({
    userId,
    status: { $ne: 'active' },
  });
  if (subscription) {
    subscription.planId = plan._id;
    subscription.status = 'active';
    subscription.startDate = startDate;
    subscription.endDate = endDate;
    subscription.featureUsages = featureUsages;
    subscription.planHistory = [];
    subscription.renewalCount = 1;
    subscription.lastRenewalDate = startDate;
    subscription.cancelAtPeriodEnd = false;
    subscription.stripeSubscriptionId = null;
    subscription.stripeCustomerId = null;
  } else {
    subscription = new Subscription({
      userId,
      planId: plan._id,
      status: 'active',
      startDate,
      endDate,
      featureUsages,
      planHistory: [],
      renewalCount: 1,
      lastRenewalDate: startDate,
      cancelAtPeriodEnd: false,
      stripeSubscriptionId: null,
      stripeCustomerId: null,
    });
  }
  await subscription.save();

  // Create payment record (free)
  const payment = new Payment({
    userId,
    subscriptionId: subscription._id,
    planId: plan._id,
    planDetails: {
      name: plan.name,
      price: 0,
    },
    email,
    status: 'succeeded',
    paymentType: 'free',
    amount: 0,
    stripePaymentIntentId: null,
  });
  await payment.save();

  await userModel.findByIdAndUpdate(userId, { planId: plan._id });

  return subscription;
}

export async function processPaidPlanSubscription(userId, email, plan) {
  if (!plan.stripePriceId) {
    const error = new Error('Paid plan missing Stripe price ID');
    error.statusCode = 400;
    throw error;
  }

  // Find or create Stripe customer
  let customer = null;
  const stripeCustomerList = await stripeClient.customers.list({
    email,
    limit: 1,
  });
  if (stripeCustomerList.data.length > 0) {
    customer = stripeCustomerList.data[0];
  } else {
    customer = await stripeClient.customers.create({
      email,
      metadata: { userId: String(userId), planId: String(plan._id) },
    });
  }

  // Create Stripe checkout session
  const session = await stripeClient.checkout.sessions.create({
    mode: 'subscription',
    payment_method_types: ['card'],
    customer: customer.id,
    line_items: [
      {
        price: plan.stripePriceId,
        quantity: 1,
      },
    ],
    billing_address_collection: 'required',
    customer_update: {
      address: 'auto',
      name: 'auto',
    },
    automatic_tax: {
      enabled: true, // ✅ Enable automatic tax calculation
    },
    metadata: {
      userId: String(userId),
      planId: String(plan._id),
      planName: plan.name,
    },
    allow_promotion_codes: true,
    success_url: `${process.env.CLIENT_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${process.env.CLIENT_URL}/subscription`,
  });

  // Save payment record with status processing (no subscription changes here!)
  const payment = new Payment({
    userId,
    planId: plan._id,
    planDetails: { name: plan.name, price: plan.price },
    email,
    status: 'processing',
    paymentType: 'stripe',
    amount: plan.price,
    stripePaymentIntentId: 'checkout_via_session_' + session.id,
  });
  await payment.save();

  return session.id;
}
