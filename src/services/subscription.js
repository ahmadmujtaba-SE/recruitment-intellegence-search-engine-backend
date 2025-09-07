import Subscription from '../models/Subscription.js';

export const createSubscription = async (data) => {
  const subscription = new Subscription(data);
  return await subscription.save();
};

export const getAllSubscriptions = async () => {
  return await Subscription.find().populate('planId userId');
};

export const getSubscriptionById = async (id) => {
  return await Subscription.findById(id).populate('planId userId');
};

export const updateSubscription = async (id, data) => {
  const subscription = await Subscription.findById(id);
  if (!subscription) throw new Error('');

  // Optional: push old plan to history if plan changes
  if (
    data.planId &&
    data.planId.toString() !== subscription.planId.toString()
  ) {
    subscription.planHistory.push({
      planId: subscription.planId,
      startDate: subscription.startDate,
    });
    subscription.planId = data.planId;
    subscription.startDate = new Date();
    subscription.featureUsages = [];
  }

  Object.assign(subscription, data);
  return await subscription.save();
};

export const deleteSubscription = async (id) => {
  return await Subscription.findByIdAndDelete(id);
};
