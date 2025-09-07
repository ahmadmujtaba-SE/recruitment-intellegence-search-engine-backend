import express from 'express';
import { protect, authorize } from '../../middleware/admin/authMiddleware.js';
import { getDashboardStats } from '../../controllers/admin/adminStats.js';

const router = express.Router();

router.get(
  '/stats',
  protect,
  authorize('superadmin', 'admin'),
  getDashboardStats
);

export default router;
