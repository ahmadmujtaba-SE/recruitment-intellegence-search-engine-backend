import * as userService from '../services/OTP.js';
import { getUserData } from '../services/user.js';
import { createSecretToken } from '../utils/SecretToken.js';

export async function requestVerificationEmail(req, res) {
  try {
    const { email } = req.body;
    const user = await userService.findUserByEmail(email);
    if (!user) return res.status(404).json({ message: 'User not found' });

    await userService.sendVerificationEmail(user);
    res.json({ message: 'Verification email sent' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

export async function verifyEmail(req, res) {
  try {
    const { token } = req.query;
    await userService.verifyEmailToken(token);
    res.json({ message: 'Email verified successfully' });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
}

export async function requestPasswordReset(req, res) {
  try {
    const { email } = req.body;
    const user = await userService.findUserByEmail(email);
    if (!user) return res.status(404).json({ message: 'User not found' });

    await userService.sendPasswordResetEmail(user);
    res.json({ message: 'Password reset email sent' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

export async function resetPassword(req, res) {
  try {
    const { token, password } = req.body;
    await userService.resetPassword(token, password);
    res.json({ message: 'Password reset successful' });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
}

// for 2FA

// controllers/authController.js

export const toggle2FA = async (req, res) => {
  try {
    const { enable, role = 'user' } = req.body;
    const userId = req.user.id;

    const result = await userService.toggleTwoFA(userId, enable, role);
    res
      .status(200)
      .json({ success: true, twoFactorEnabled: result.twoFactorEnabled });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const send2FACode = async (req, res) => {
  try {
    const userId = req.user.id;
    const { role = 'user' } = req.body;
    console.log('User ID:', userId); // Debugging line

    const { email } = await userService.send2FACode(userId, role);
    res.status(200).json({ success: true, message: `Code sent to ${email}` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const verify2FACode = async (req, res) => {
  try {
    const { code, role = 'user' } = req.body;
    const userId = req.user.id;

    if (!code) {
      return res
        .status(400)
        .json({ success: false, message: 'Code is required' });
    }

    await userService.verify2FACode(userId, code, role);

    // Fetch user/admin based on role
    const user = await userService.getUserById(userId, role);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: `${role} not found` });
    }

    const token = createSecretToken({ id: user._id });
    const userData = await getUserData(user);

    console.log('User Data:', userData); // Debugging

    return res.status(200).json({
      success: true,
      message: '2FA verified successfully',
      data: { token, user: userData },
    });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};
