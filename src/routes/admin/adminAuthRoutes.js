import express from 'express';
import * as controller from '../../controllers/admin/adminUserController.js';
import { protect, authorize } from '../../middleware/admin/authMiddleware.js';

const router = express.Router();

// Public route
router.post('/admin-login', controller.login);

// Protected routes
router.post(
  '/add-admin-user',
  protect,
  authorize('superadmin', 'admin'),
  controller.createAdminUser
);
router.get('/get-all-admin', protect, controller.getAdminUsers);
router.get('/get-admin/:id', protect, controller.getSingleAdmin);
router.get('/get-admin-user/:id', protect, controller.getAdminUserById);
router.put('/update-admin-user/:id', protect, controller.updateAdminUser);
router.put('/update-status/:id', protect, controller.toggleAdminStatus);
router.put('/change-password/:id', protect, controller.changeAdminPassword);
router.delete(
  '/delete-admin-user/:id',
  protect,
  authorize('superadmin', 'admin'),
  controller.deleteAdminUser
);

export default router;
