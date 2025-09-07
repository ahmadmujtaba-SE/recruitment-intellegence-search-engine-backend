import Subscription from '../../models/Subscription.js';
import * as service from '../../services/admin/adminSubscriptionService.js';

export const getAllSubscriptionsController = async (req, res) => {
  try {
    console.log(req.query, 'j');
    const result = await service.getAllSubscriptions(req.query);
    res.status(200).json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

export const getSingleSubscription = async (req, res) => {
  try {
    const { id } = req.params;
    const sub = await Subscription.findById(id)
      .populate('userId', 'name email')
      .populate('planId', 'name price');
    if (!sub)
      return res.status(404).json({ message: 'Subscription not found' });
    res.json(sub);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

export const updateSubscriptionStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatuses = ['active', 'trialing', 'canceled', 'expired'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status value' });
    }

    const updated = await Subscription.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    );

    if (!updated)
      return res.status(404).json({ message: 'Subscription not found' });
    res.json({ message: 'Status updated', data: updated });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

export const deleteSubscription = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Subscription.findByIdAndDelete(id);
    if (!deleted)
      return res.status(404).json({ message: 'Subscription not found' });
    res.json({ message: 'Subscription deleted successfully' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};
