import Subscription from '../../models/Subscription.js';
import { userModel } from '../../models/user.js';
import { getPagination } from '../../utils/admin/pagination.js';
import mongoose from 'mongoose';

export const getAllSubscriptions = async (query) => {
  const { page, limit, skip } = getPagination(query);

  const filter = {};

  if (query.status) {
    filter.status = query.status;
  }

  if (query.planId && mongoose.Types.ObjectId.isValid(query.planId)) {
    filter.planId = query.planId;
  }

  if (query.userName) {
    const matchingUsers = await userModel
      .find({ name: { $regex: query.userName, $options: 'i' } })
      .select('_id');
    const userIds = matchingUsers.map((u) => u._id);
    filter.userId = { $in: userIds };
  }

  const [subscriptions, total] = await Promise.all([
    Subscription.find(filter)
      .populate('userId', 'name email')
      .populate('planId', 'name price')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Subscription.countDocuments(filter),
  ]);

  return {
    data: subscriptions,
    page,
    total,
    totalPages: Math.ceil(total / limit),
  };
};
