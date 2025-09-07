import express from 'express';
import * as controller from '../../controllers/admin/customerController.js';
import { protect, authorize } from '../../middleware/admin/authMiddleware.js';

const router = express.Router();

router.get(
  '/get-all',
  protect,
  authorize('superadmin', 'admin'),
  controller.getAllCustomers
);
router.delete(
  '/:id',
  protect,
  authorize('superadmin', 'admin'),
  controller.deleteCustomer
);
router.put(
  '/:id/status',
  protect,
  authorize('superadmin', 'admin'),
  controller.toggleCustomerStatus
);
router.get(
  '/:id',
  protect,
  authorize('superadmin', 'admin'),
  controller.getSingleCustomer
);

router.put(
  '/:id/plan',
  protect,
  authorize('superadmin', 'admin'),
  controller.updateCustomerPlanController
);
export default router;
