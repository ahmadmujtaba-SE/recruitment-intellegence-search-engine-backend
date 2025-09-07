import Plan from '../../models/admin/Plan.js';
import Stripe from 'stripe';
import process from 'process';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

export async function createPlan(data) {
  const { name, description, price, priceType, isFree } = data;

  let stripeProductId = null;
  let stripePriceId = null;

  // Only create product/price for paid plans
  if (!isFree && price > 0) {
    // Create Stripe Product
    const product = await stripe.products.create({
      name,
      description,
    });
    stripeProductId = product.id;

    const stripeInterval = priceType === 'monthly' ? 'month' : 'year';

    // Create Stripe Price
    const priceObj = await stripe.prices.create({
      product: stripeProductId,
      unit_amount: price * 100, // in cents
      currency: 'usd',
      recurring: {
        interval: stripeInterval, // 'month' or 'year'
      },
    });
    stripePriceId = priceObj.id;
  }

  const plan = new Plan({
    ...data,
    stripeProductId,
    stripePriceId,
  });

  return await plan.save();
}

export async function getAllPlans() {
  return await Plan.find();
}

export async function getPlanById(id) {
  return await Plan.findById(id);
}

export async function updatePlan(id, data) {
  const existingPlan = await Plan.findById(id);
  if (!existingPlan) throw new Error('Plan not found');

  const {
    name,
    description,
    price,
    priceType, // 'monthly' | 'yearly'
    isFree,
  } = data;

  let stripePriceId = existingPlan.stripePriceId;

  // Determine if Stripe update is needed
  const isPaid = !isFree && price > 0;
  const priceChanged = existingPlan.price !== price;
  const intervalChanged = existingPlan.priceType !== priceType;

  if (isPaid && (priceChanged || intervalChanged)) {
    // Fallback: create product if it's missing
    if (!existingPlan.stripeProductId) {
      const product = await stripe.products.create({
        name,
        description,
      });
      existingPlan.stripeProductId = product.id;
    }

    // ✅ Convert to valid Stripe interval
    const stripeInterval = priceType === 'monthly' ? 'month' : 'year';

    // Create new price for updated price/interval
    const priceObj = await stripe.prices.create({
      product: existingPlan.stripeProductId,
      unit_amount: price * 100,
      currency: 'usd',
      recurring: {
        interval: stripeInterval,
      },
    });

    stripePriceId = priceObj.id;
  }

  // Update plan in DB
  existingPlan.set({
    ...data,
    stripePriceId,
  });

  return await existingPlan.save();
}

export async function deletePlan(id) {
  const plan = await Plan.findById(id);
  if (!plan) return false;

  // Delete Stripe product (only for paid plans)
  if (plan.stripeProductId) {
    try {
      await stripe.products.update(plan.stripeProductId, { active: false }); // Deactivates product and linked prices
    } catch (err) {
      console.warn(
        `⚠️ Failed to deactivate Stripe product ${plan.stripeProductId}:`,
        err.message
      );
    }
  }

  // Delete from MongoDB
  await plan.deleteOne();
  return true;
}

export const togglePublic = async (id) => {
  const plan = await Plan.findById(id);
  if (!plan) throw new Error('Plan not found');
  plan.isPublic = !plan.isPublic;
  return plan.save();
};

export const toggleArchived = async (id) => {
  const plan = await Plan.findById(id);
  if (!plan) throw new Error('Plan not found');
  plan.isArchived = !plan.isArchived;
  return plan.save();
};
