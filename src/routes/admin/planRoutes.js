import express from 'express';
import * as planController from '../../controllers/admin/planController.js';
import { protect, authorize } from '../../middleware/admin/authMiddleware.js';

const router = express.Router();

// Create new plan
router.post(
  '/',
  protect,
  authorize('superadmin', 'admin'),
  planController.createPlan
);

// Get all plans (optionally paginated and filtered)
router.get(
  '/',
  protect,
  authorize('superadmin', 'admin'),
  planController.getAllPlans
);

// Get single plan by ID
router.get(
  '/:id',
  protect,
  authorize('superadmin', 'admin'),
  planController.getPlanById
);

// Update plan
router.put(
  '/:id',
  protect,
  authorize('superadmin', 'admin'),
  planController.updatePlan
);

// Update plan status
router.patch(
  '/:id/toggle-public',
  protect,
  authorize('superadmin', 'admin'),
  planController.toggleIsPublic
);

// Update plan status
router.patch(
  '/:id/toggle-archived',
  protect,
  authorize('superadmin', 'admin'),
  planController.toggleIsArchived
);

// Delete plan
router.delete(
  '/:id',
  protect,
  authorize('superadmin', 'admin'),
  planController.deletePlan
);

export default router;
