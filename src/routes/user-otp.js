import express from 'express';
import {
  requestVerificationEmail,
  verifyEmail,
  requestPasswordReset,
  resetPassword,
  toggle2FA,
  send2FACode,
  verify2FACode,
} from '../controllers/user.otp.js';
import { authOrProtect } from '../middleware/auth.js';

const router = express.Router();

router.post('/verify-email/request', requestVerificationEmail);

router.get('/verify-email', verifyEmail);

router.post('/reset-password/request', requestPasswordReset);

router.post('/reset-password', resetPassword);

// For 2FA
// Enable/Disable 2FA
router.patch('/2fa/toggle', authOrProtect, toggle2FA);
router.post('/2fa/send', authOrProtect, send2FACode);
router.post('/2fa/verify', authOrProtect, verify2FACode);

export default router;
