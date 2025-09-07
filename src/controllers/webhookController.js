import Stripe from 'stripe';
import Payment from '../models/Payment.js';
import Subscription from '../models/Subscription.js';
import { userModel } from '../models/user.js';
import Plan from '../models/admin/Plan.js';
import process from 'process';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

async function cancelStripeSubscription(subscriptionId) {
  if (!subscriptionId) return;
  try {
    await stripe.subscriptions.cancel(subscriptionId);
    console.log(`🛑 Canceled Stripe subscription ${subscriptionId}`);
  } catch (err) {
    console.warn(
      `⚠️ Failed to cancel Stripe subscription ${subscriptionId}:`,
      err.message
    );
  }
}

// 🔧 UTIL: Create or update subscription in DB
async function createOrUpdateSubscription({
  userId,
  planId,
  subscriptionId,
  customerId,
}) {
  const plan = await Plan.findById(planId);
  if (!plan) throw new Error('Plan not found');

  const stripeSubscription =
    await stripe.subscriptions.retrieve(subscriptionId);
    console.log("stripe Subscription 35", stripeSubscription)

  const featureUsages = plan.features.map((f) => ({
    featureKey: f.featureKey,
    used: 0,
    limit: f.limit ?? null,
  }));

  // Find existing subscription by stripeSubscriptionId or any user subscription (regardless of status)
  let subscription = await Subscription.findOne({
    stripeSubscriptionId: subscriptionId,
  });
  if (!subscription) {
    subscription = await Subscription.findOne({ userId });
  }

  if (subscription) {
    // Archive old period to history
    subscription.planHistory.push({
      planId: subscription.planId,
      startDate: subscription.startDate,
      endDate: new Date(),
      featureUsages: subscription.featureUsages,
      status: 'canceled',
      reason: 'Replaced by new subscription event',
    });

    // Cancel old subscription in Stripe if different subscriptionId
    if (
      subscription.stripeSubscriptionId &&
      subscription.stripeSubscriptionId !== subscriptionId
    ) {
      await cancelStripeSubscription(subscription.stripeSubscriptionId);
    }

    // Update subscription with new data
    subscription.planId = planId;
    subscription.startDate = new Date(
      stripeSubscription.current_period_start * 1000
    );
    subscription.endDate = null; // paid plan has no fixed endDate usually
    subscription.nextRenewalDate = new Date(
      stripeSubscription.current_period_end * 1000
    );
    subscription.featureUsages = featureUsages;
    subscription.stripeSubscriptionId = subscriptionId;
    subscription.stripeCustomerId = customerId;
    subscription.status = 'active';
    subscription.cancelAtPeriodEnd = false;
    subscription.renewalCount = (subscription.renewalCount || 0) + 1;
    subscription.lastRenewalDate = new Date();

    await subscription.save();
    console.log('♻️ Updated existing subscription:', subscription._id);
  } else {
    subscription = new Subscription({
      userId,
      planId,
      status: 'active',
      startDate: new Date(stripeSubscription.current_period_start * 1000),
      endDate: null,
      nextRenewalDate: new Date(stripeSubscription.current_period_end * 1000),
      stripeSubscriptionId: subscriptionId,
      stripeCustomerId: customerId,
      featureUsages,
      planHistory: [],
      renewalCount: 1,
      lastRenewalDate: new Date(),
      cancelAtPeriodEnd: false,
    });
    await subscription.save();
    console.log('✅ Created new subscription:', subscription._id);
  }

  await userModel.findByIdAndUpdate(userId, { planId });
}

// 🔧 UTIL: Update payment status
async function updatePaymentStatus(intentId, status) {
  const payment = await Payment.findOneAndUpdate(
    { stripePaymentIntentId: intentId },
    { status },
    { new: true }
  );
  if (payment) {
    console.log(`💳 Payment status "${status}" updated for: ${intentId}`);
  } else {
    console.warn(`⚠️ Payment not found for intentId: ${intentId}`);
  }
}

// 🔧 HANDLER: Stripe Checkout completed
async function handleCheckoutCompleted(session) {
  const userId = session.metadata?.userId;
  const planId = session.metadata?.planId;
  const subscriptionId = session.subscription;
  const customerId = session.customer;

  if (!userId || !planId || !subscriptionId || !customerId) {
    console.warn('⚠️ Missing metadata in checkout session');
    return;
  }

  await createOrUpdateSubscription({
    userId,
    planId,
    subscriptionId,
    customerId,
  });
  await updatePaymentStatus('checkout_via_session_' + session.id, 'succeeded');
}

// 🔧 HANDLER: Invoice succeeded (backup confirmation)
async function handleInvoiceSuccess(invoice) {
  const intentId = invoice.payment_intent;
  if (!intentId) {
    console.warn('⚠️ No payment_intent on invoice.payment_succeeded event');
    return;
  }

  const intent = await stripe.paymentIntents.retrieve(intentId);

  if (!intent?.metadata?.userId || !intent?.metadata?.planId) {
    console.warn('⚠️ Missing metadata in invoice.payment_succeeded');
    return;
  }

  await createOrUpdateSubscription({
    userId: intent.metadata.userId,
    planId: intent.metadata.planId,
    subscriptionId: intent.subscription,
    customerId: intent.customer,
  });

  await updatePaymentStatus(intent.id, 'succeeded');
}

// 🔧 HANDLER: Subscription updated (e.g. cancel_at_period_end, current_period_end)
async function handleSubscriptionUpdate(data) {
  const subscription = await Subscription.findOne({
    stripeSubscriptionId: data.id,
  });
  if (subscription) {
    subscription.cancelAtPeriodEnd = data.cancel_at_period_end ?? false;

    if (subscription.cancelAtPeriodEnd) {
      subscription.endDate = new Date(data.current_period_end * 1000);
    } else {
      subscription.endDate = null;
    }

    await subscription.save();
    console.log('📅 Subscription updated:', subscription._id);
  } else {
    console.warn('⚠️ Subscription not found during update:', data.id);
  }
}

// 🔧 HANDLER: Subscription canceled or deleted
async function handleSubscriptionDeleted(data) {
  const subscription = await Subscription.findOne({
    stripeSubscriptionId: data.id,
  });
  if (subscription) {
    subscription.status = 'canceled';
    subscription.endDate = new Date();

    // Archive current subscription period to history with reason
    subscription.planHistory.push({
      planId: subscription.planId,
      startDate: subscription.startDate,
      endDate: subscription.endDate,
      featureUsages: subscription.featureUsages,
      status: 'canceled',
      reason: 'Subscription canceled by Stripe',
    });

    await subscription.save();
    console.log('🗑️ Subscription canceled:', subscription._id);
  } else {
    console.warn('⚠️ Subscription not found during deletion:', data.id);
  }
}

// ✅ WEBHOOK CONTROLLER
export const webhookController = async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.rawBody || req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error('❌ Webhook verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  const { type, data } = event;
  const object = data.object;

  try {
    console.log(`📦 Stripe event: ${type}`);

    switch (type) {
      case 'checkout.session.completed':
        await handleCheckoutCompleted(object);
        break;

      case 'invoice.payment_succeeded':
        await handleInvoiceSuccess(object);
        break;

      case 'invoice.payment_failed':
        if (object.payment_intent) {
          await updatePaymentStatus(object.payment_intent, 'failed');
        }
        break;

      case 'payment_intent.canceled':
        await updatePaymentStatus(object.id, 'canceled');
        break;

      case 'customer.subscription.updated':
        await handleSubscriptionUpdate(object);
        break;

      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(object);
        break;

      // Optional logs for debugging
      case 'customer.subscription.created':
        console.log('✅ Subscription created:', object.id);
        break;

      case 'invoice.created':
        console.log('🧾 Invoice created:', object.id);
        break;

      case 'invoice.finalized':
        console.log('✅ Invoice finalized:', object.id);
        break;

      case 'payment_intent.succeeded':
        console.log('⚠️ PaymentIntent succeeded (logged only):', object.id);
        break;

      default:
        console.log(`⚠️ Unhandled event type: ${type}`);
    }

    return res.status(200).json({ received: true });
  } catch (err) {
    console.error('🔥 Error processing webhook:', err);
    return res.status(500).json({ error: 'Webhook handler error' });
  }
};
