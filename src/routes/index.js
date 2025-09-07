import userRoutes from '../routes/user.js';
import resumeRoutes from '../routes/resume.js';
import projecRoutes from '../routes/project.js';
import interviewRoutes from '../routes/interview.js';
import paymentRoutes from '../routes/paymentRoutes.js';
import subscriptionRoutes from '../routes/subscription.js';
import otpRoutes from '../routes/user-otp.js';

import adminRoutes from '../routes/admin/adminAuthRoutes.js';
import customerRoutes from '../routes/admin/customerRoutes.js';
import plansRoutes from '../routes/admin/planRoutes.js';
import adminSubscriptionRoutes from '../routes/admin/adminSubscription.js';
import adminStats from '../routes/admin/adminStats.js';
import express from 'express';

const router = express.Router();

const defaultRoutes = [
  {
    path: '/auth',
    route: userRoutes,
  },
  {
    path: '/project',
    route: projecRoutes,
  },
  {
    path: '/resume',
    route: resumeRoutes,
  },
  {
    path: '/interview',
    route: interviewRoutes,
  },
  {
    path: '/payment',
    route: paymentRoutes,
  },
  {
    path: '/subscription',
    route: subscriptionRoutes,
  },
  {
    path: '/otp',
    route: otpRoutes,
  },

  // admin routes
  {
    path: '/admin',
    route: adminRoutes,
  },
  {
    path: '/admin/customers',
    route: customerRoutes,
  },
  {
    path: '/admin/plans',
    route: plansRoutes,
  },
  {
    path: '/admin/subscriptions',
    route: adminSubscriptionRoutes,
  },
  {
    path: '/admin/dashboard',
    route: adminStats,
  },
];

defaultRoutes.forEach((route) => {
  router.use(route.path, route.route);
});

export default router;
