import { userModel } from '../../models/user.js';
import Subscription from '../../models/Subscription.js';
import Payment from '../../models/Payment.js';
import moment from 'moment';

export const getDashboardStats = async (req, res) => {
  try {
    const startOfYear = moment().startOf('year').toDate();

    // Recruiters
    const totalRecruiters = await userModel.countDocuments({
      role: 'recruiter',
    });
    const paidRecruiters = await Subscription.countDocuments({
      status: 'active',
    });

    // Total Revenue (using plan lookup)
    const totalRevenueAgg = await Payment.aggregate([
      {
        $match: {
          status: 'succeeded',
          createdAt: { $gte: startOfYear },
        },
      },
      {
        $lookup: {
          from: 'plans',
          localField: 'planId',
          foreignField: '_id',
          as: 'plan',
        },
      },
      { $unwind: '$plan' },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$plan.price' },
        },
      },
    ]);
    const totalRevenue = totalRevenueAgg[0]?.totalRevenue || 0;

    // Monthly User Signups
    const monthlyUsersRaw = await userModel.aggregate([
      {
        $match: {
          role: 'recruiter',
          createdAt: { $gte: startOfYear },
        },
      },
      {
        $group: {
          _id: { month: { $month: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.month': 1 } },
    ]);

    // Monthly Revenue (with plan price lookup)
    const monthlyRevenueRaw = await Payment.aggregate([
      {
        $match: {
          status: 'succeeded',
          createdAt: { $gte: startOfYear },
        },
      },
      {
        $lookup: {
          from: 'plans',
          localField: 'planId',
          foreignField: '_id',
          as: 'plan',
        },
      },
      { $unwind: '$plan' },
      {
        $group: {
          _id: { month: { $month: '$createdAt' } },
          revenue: { $sum: '$plan.price' },
        },
      },
      { $sort: { '_id.month': 1 } },
    ]);

    const monthlyUsers = monthlyUsersRaw.map((item) => ({
      month: moment()
        .month(item._id.month - 1)
        .format('MMM'),
      count: item.count,
    }));

    const monthlyRevenue = monthlyRevenueRaw.map((item) => ({
      month: moment()
        .month(item._id.month - 1)
        .format('MMM'),
      revenue: item.revenue,
    }));

    res.json({
      totalRecruiters,
      paidRecruiters,
      totalRevenue,
      monthlyUsers,
      monthlyRevenue,
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};
