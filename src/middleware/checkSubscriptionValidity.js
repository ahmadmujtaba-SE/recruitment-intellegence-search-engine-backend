import Subscription from '../models/Subscription.js';

const checkSubscriptionValidity = async (req, res, next) => {
  const userId = req.user._id || req.user.id;
  console.log('Checking subscription validity for user:', userId);

  const subscription = await Subscription.findOne({
    userId,
    status: 'active',
  }).populate('planId');

  if (!subscription || !subscription.planId) {
    console.log('No active subscription or missing planId.');
    return res.status(403).json({ message: 'No active subscription found.' });
  }

  const plan = subscription.planId;
  let isExpired = false;

  // --- FREE PLAN LOGIC ---
  if (plan.isFree) {
    const days = plan.dayLimit || 0;
    const freeEndDate = new Date(
      subscription.startDate.getTime() + days * 86400000
    );
    isExpired = new Date() > freeEndDate;

    console.log('Free plan end date:', freeEndDate);
    console.log('Is free plan expired?', isExpired);
  }

  // --- PAID PLAN LOGIC ---
  else {
    if (subscription.cancelAtPeriodEnd && subscription.endDate) {
      isExpired = new Date() > new Date(subscription.endDate);
      console.log('Paid plan end date (cancelled):', subscription.endDate);
    } else if (subscription.nextRenewalDate) {
      isExpired = new Date() > new Date(subscription.nextRenewalDate);
      console.log('Next renewal date:', subscription.nextRenewalDate);
    }

    console.log('Is paid plan expired?', isExpired);
  }

  if (isExpired) {
    console.log('Subscription is expired.');
    return res.status(403).json({
      message: 'Your subscription has expired. Please renew to continue.',
    });
  }

  console.log('Subscription is valid.');
  req.subscription = subscription;
  next();
};

export default checkSubscriptionValidity;
