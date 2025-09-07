import { userModel } from '../../models/user.js';
import Plan from '../../models/admin/Plan.js';
import { buildFilter, getPagination } from '../../utils/admin/pagination.js';
import mongoose from 'mongoose';
import Subscription from '../../models/Subscription.js';

export const getAllCustomers = async (query) => {
  const { page, limit, skip } = getPagination(query);
  const filter = buildFilter(query, ['name', 'email']);

  // Filter by specific planId (from dropdown)
  if (query.plan && mongoose.Types.ObjectId.isValid(query.plan)) {
    filter.planId = query.plan;
  }

  // Filter for customers with no plan
  if (query.noPlan === 'true') {
    filter.planId = { $exists: false };
  }

  const [customers, total] = await Promise.all([
    userModel
      .find(filter)
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 })
      .populate('planId', 'name price'),
    userModel.countDocuments(filter),
  ]);

  return {
    data: customers,
    page,
    total,
    totalPages: Math.ceil(total / limit),
  };
};

export const fetchSingleCustomer = async (id) => {
  const customer = await userModel.findById(id).populate('planId').lean();
  if (!customer) {
    const error = new Error('User not found');
    error.status = 404;
    throw error;
  }
  return customer;
};

export const deleteCustomer = async (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error('Invalid customer ID');
  }
  await userModel.findByIdAndUpdate(id, { deletedAt: new Date() });
};

export const toggleCustomerStatus = async (id, active) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error('Invalid customer ID');
  }
  const updated = await userModel.findByIdAndUpdate(
    id,
    { active },
    { new: true }
  );
  if (!updated) throw new Error('Customer not found');
  return updated;
};

export const updateCustomerPlan = async (userId, planId) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    const error = new Error('Invalid user ID');
    error.status = 400;
    throw error;
  }

  if (!mongoose.Types.ObjectId.isValid(planId)) {
    const error = new Error('Invalid plan ID');
    error.status = 400;
    throw error;
  }

  const user = await userModel.findOne({
    _id: userId,
    deletedAt: { $exists: false },
  });
  if (!user) {
    const error = new Error('User not found');
    error.status = 404;
    throw error;
  }

  const plan = await Plan.findById(planId);
  if (!plan) {
    const error = new Error('Plan not found');
    error.status = 404;
    throw error;
  }

  // Update user's plan
  user.planId = plan._id;
  await user.save();

  // Prepare new feature usages
  const featureUsages = plan.features.map((f) => ({
    featureKey: f.featureKey,
    used: 0,
    limit: f.limit ?? null,
  }));

  const existingSub = await Subscription.findOne({ userId, status: 'active' });

  if (existingSub) {
    // Push current plan to history
    existingSub.planHistory.push({
      planId: existingSub.planId,
      startDate: existingSub.startDate,
    });

    existingSub.planId = plan._id;
    existingSub.startDate = new Date();
    existingSub.featureUsages = featureUsages;

    // keep status and stripe fields unchanged
    await existingSub.save();
  } else {
    // Create new subscription
    const newSub = new Subscription({
      userId,
      planId: plan._id,
      status: 'active',
      startDate: new Date(),
      featureUsages,
      planHistory: [],
    });
    await newSub.save();
  }

  return user;
};
