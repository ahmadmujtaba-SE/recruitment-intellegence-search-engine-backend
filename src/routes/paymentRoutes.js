import express from 'express';
import {
  cancelUserSubscription,
  createCheckoutSession,
  createStripePortal,
  startFreeTrial,
} from '../controllers/paymentController.js';
import auth from '../middleware/auth.js';

const router = express.Router();

router.post('/free-trial', auth, startFreeTrial);

router.post('/create-checkout-session', auth, createCheckoutSession);
router.post('/stripe-portal', auth, createStripePortal);
router.get('/cancel-subscription', auth, cancelUserSubscription);

export default router;
