import { userModel } from '../models/user.js';
import AdminUser from '../models/admin/adminUser.js';
import { generateToken, verifyToken } from '../utils/jwt.js';
import { sendMail } from '../utils/sendEmail.js';
import {
  verificationEmailTemplate,
  resetPasswordEmailTemplate,
} from '../templates/emailTemplate.js';

import process from 'process';
import { generateSixDigitCode } from '../utils/SecretToken.js';
import dotenv from 'dotenv';
dotenv.config({ path: '/home/ubuntu/RISE_Backend/.env' });
const CLIENT_URL = process.env.CLIENT_URL || 'https://use-rise.com'; // e.g. https://yourapp.com


export async function sendVerificationEmail(user) {
  const token = generateToken({ id: user._id, type: 'verify' });
  const link = `${CLIENT_URL}/verify-email?token=${token}`;
  const html = verificationEmailTemplate(user.name, link);
  await sendMail({
    to: user.email,
    subject: 'Verify Your Email',
    html,
  });
}

export async function sendPasswordResetEmail(user) {
  const token = generateToken({ id: user._id, type: 'reset' });
  const link = `${CLIENT_URL}/reset-password?token=${token}`;
  const html = resetPasswordEmailTemplate(user.name, link);

  await sendMail({
    to: user.email,
    subject: 'Reset Your Password',
    html,
  });
}

export async function verifyEmailToken(token) {
  const payload = verifyToken(token);
  if (payload.type !== 'verify') throw new Error('Invalid token type');

  const user = await userModel.findById(payload.id);
  if (!user) throw new Error('User not found');

  if (user.verified) return user;

  user.verified = true;
  user.verifyAt = new Date();
  await user.save();

  return user;
}

export async function resetPassword(token, newPassword) {
  const payload = verifyToken(token);
  if (payload.type !== 'reset') throw new Error('Invalid token type');

  const user = await userModel.findById(payload.id);
  if (!user) throw new Error('User not found');

  user.password = newPassword;
  await user.save();

  return user;
}

export async function findUserByEmail(email) {
  return userModel.findOne({ email });
}

// for 2FA
const getModelByRole = (role) => {
  if (role === 'admin') return AdminUser;
  return userModel;
};

export const getUserById = async (userId, role = 'user') => {
  const model = getModelByRole(role);
  return model.findById(userId);
};

export const toggleTwoFA = async (userId, enable, role = 'user') => {
  const model = getModelByRole(role);
  const user = await model.findById(userId);
  if (!user) throw new Error(`${role} not found`);

  user.twoFactorEnabled = enable;
  await user.save();

  return user;
};

export const send2FACode = async (userId, role = 'user') => {
  const model = getModelByRole(role);
  const user = await model.findById(userId);
  if (!user) throw new Error(`${role} not found`);
  if (!user.twoFactorEnabled)
    throw new Error('2FA is not enabled for this user');

  const code = generateSixDigitCode();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  user.twoFactorCode = code;
  user.twoFactorCodeExpiresAt = expiresAt;
  user.twoFactorCodeUsed = false;
  await user.save();

  const html = `
    <div style="font-family: Arial, sans-serif; padding: 20px; color: #333">
      <h2 style="color: #222">Two-Factor Authentication (2FA)</h2>
      <p>Hello <strong>${user.name || 'user'}</strong>,</p>
      <p>Your verification code is:</p>
      <div style="font-size: 28px; font-weight: bold; margin: 20px 0; color: #000;">
        ${code}
      </div>
      <p>This code will expire in <strong>10 minutes</strong>.</p>
      <p>If you did not attempt to log in, please secure your account immediately.</p>
      <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee" />
      <p style="font-size: 12px; color: #888">
        This message was sent by RISE. Please do not share your code with anyone.
      </p>
    </div>
  `;

  await sendMail({
    to: user.email,
    subject: 'Your RISE 2FA Verification Code',
    html,
  });

  return { email: user.email };
};

export const verify2FACode = async (userId, code, role = 'user') => {
  const model = getModelByRole(role);
  const user = await model.findById(userId);
  if (!user) throw new Error(`${role} not found`);
  if (!user.twoFactorEnabled) throw new Error('2FA not enabled');

  if (user.twoFactorCodeUsed)
    throw new Error('This code has already been used');
  if (user.twoFactorCode !== code) throw new Error('Invalid 2FA code');
  if (new Date() > user.twoFactorCodeExpiresAt) throw new Error('Code expired');

  user.twoFactorCodeUsed = true;
  await user.save();
};
