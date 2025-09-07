import Payment from '../models/Payment.js';
import Subscription from '../models/Subscription.js';
import { userModel } from '../models/user.js';
import Plan from '../models/admin/Plan.js';

export const getCurrentSubscription = async (req, res) => {
  try {
    const user = await userModel.findById(req.user.id).populate('planId');
    const subscription = await Subscription.findOne({
      userId: req.user.id,
      status: "active",
    });

    if (!subscription) {
      return res.status(404).json({
        success: false,
        message: 'No active subscription found',
      });
    }

    res.status(200).json({
      status: 'success',
      data: { user, subscription },
    });
  } catch (error) {
    console.error('Error fetching subscription:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching subscription',
    });
  }
};

export const incrementFeatureUsage = async (req, res) => {
  try {
    const userId = req.user.id;
    const { featureKey } = req.body;

    if (!featureKey) {
      return res.status(400).json({
        success: false,
        message: 'Feature key is required',
      });
    }

    const subscription = await Subscription.findOne({ userId: req.user.id });

    if (!subscription) {
      return res.status(404).json({
        success: false,
        message: 'No active subscription found',
      });
    }

    const featureIndex = subscription.featureUsages.findIndex(
      (feature) => feature.featureKey === featureKey
    );

    if (featureIndex === -1) {
      return res.status(404).json({
        success: false,
        message: `Feature '${featureKey}' not found in subscription`,
      });
    }

    const feature = subscription.featureUsages[featureIndex];
    console.log('feature', feature);

    // Check if user has reached the limit (only if limit is not null)
    if (feature.limit !== null && feature.used >= feature.limit) {
      return res.status(403).json({
        success: false,
        message: `You've reached the usage limit for ${featureKey}`,
      });
    }

    // Increment the usage (works for both limited and unlimited features)
    subscription.featureUsages[featureIndex].used += 1;
    await subscription.save();

    res.status(200).json({
      status: 'success',
      data: { subscription },
    });
  } catch (error) {
    console.error('Error incrementing feature usage:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating feature usage',
    });
  }
};;

export const resetFeatureUsage = async (req, res) => {
  try {
    const { subscriptionId } = req.params;

    const subscription = await Subscription.findById(subscriptionId);

    if (!subscription) {
      return res.status(404).json({
        success: false,
        message: 'Subscription not found',
      });
    }

    // Reset all feature usages to 0
    subscription.featureUsages.forEach((feature) => {
      feature.used = 0;
    });

    await subscription.save();

    res.status(200).json({
      status: 'success',
      data: { subscription },
    });
  } catch (error) {
    console.error('Error resetting feature usage:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while resetting feature usage',
    });
  }
};

// GET /api/user/subscription
export const getUserSubscriptionHistory = async (req, res) => {
  try {
    const userId = req.user.id;

    // Fetch active (or trialing) subscription  with plan and planHistory plans populated
    const subscription = await Subscription.findOne({
      userId,
      status: { $in: ['active', 'trialing'] },
    })
      .populate('planId')
      .lean();

    if (subscription) {
      // Populate planHistory.planId details manually because mongoose doesn't do nested populate by default in lean()
      if (subscription.planHistory?.length) {
        const planIds = subscription.planHistory.map((ph) => ph.planId);
        const plans = await Plan.find({ _id: { $in: planIds } });
        const planMap = plans.reduce((acc, plan) => {
          acc[plan._id.toString()] = plan;
          return acc;
        }, {});
        subscription.planHistory = subscription.planHistory.map((ph) => ({
          ...ph,
          planId: planMap[ph.planId.toString()] || ph.planId,
        }));
      }
    }

    // Fetch user payments sorted by most recent first
    const payments = await Payment.find({ userId })
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      subscription,
      payments,
    });
  } catch (err) {
    console.error('Fetch subscription error:', err);
    res.status(500).json({ error: 'Failed to fetch subscription info' });
  }
};
