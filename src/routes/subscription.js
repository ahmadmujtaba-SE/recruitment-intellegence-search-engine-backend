import express from 'express';
import * as controller from '../controllers/subscription.js';
import auth from '../middleware/auth.js';
import {
  getCurrentSubscription,
  incrementFeatureUsage,
} from '../controllers/subscription.js';

const router = express.Router();

// router.post('/', controller.create);
// router.get('/', controller.getAll);
// router.get('/:id', controller.getById);
// router.put('/:id', controller.update);
// router.delete('/:id', controller.remove);

// for history
router.get('/history', auth, controller.getUserSubscriptionHistory);

// Get current subscription
router.get('/current-plan', auth, getCurrentSubscription);

// Increment feature usage
router.post('/increment-usage', auth, incrementFeatureUsage);

// Admin route to reset feature usage (should have additional admin middleware)
router.post('/admin/reset-usage/:subscriptionId', controller.resetFeatureUsage);

export default router;
