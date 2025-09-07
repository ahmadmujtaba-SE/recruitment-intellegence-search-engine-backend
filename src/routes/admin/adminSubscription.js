import express from 'express';
import { protect, authorize } from '../../middleware/admin/authMiddleware.js';
import {
  deleteSubscription,
  getAllSubscriptionsController,
  getSingleSubscription,
  updateSubscriptionStatus,
} from '../../controllers/admin/adminSubscription.js';

const router = express.Router();

router.get(
  '/',
  protect,
  authorize('superadmin', 'admin'),
  getAllSubscriptionsController
);
router.get(
  '/:id',
  protect,
  authorize('superadmin', 'admin'),
  getSingleSubscription
);
router.put(
  '/:id/status',
  protect,
  authorize('superadmin', 'admin'),
  updateSubscriptionStatus
);
router.delete(
  '/:id',
  protect,
  authorize('superadmin', 'admin'),
  deleteSubscription
);

export default router;
