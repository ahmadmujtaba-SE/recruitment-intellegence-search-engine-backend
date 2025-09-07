import jwt from 'jsonwebtoken';
import process from 'process';

import { userModel } from '../models/user.js';

import AdminUser from '../models/admin/adminUser.js';

export async function authOrProtect(req, res, next) {
  try {
    let token =
      req.headers.authorization || req.cookies.token || req.body.token;

    if (!token) {
      return res.status(401).json({ error: 'Token not found' });
    }

    if (typeof token === 'string' && token.startsWith('Bearer ')) {
      token = token.slice(7, token.length);
    }

    const decoded = jwt.verify(token, process.env.SECRET_KEY);

    // Try Admin first
    const adminUser = await AdminUser.findById(decoded.id).select('-password');
    if (adminUser) {
      req.user = adminUser;
      req.role = 'admin';
      return next();
    }

    // Otherwise try regular user
    const user = await userModel.findById(decoded.id).select('-password');
    if (user) {
      req.user = user;
      req.role = 'user';
      return next();
    }

    return res.status(401).json({ error: 'Unauthorized: user not found' });
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

const auth = (req, res, next) => {
  try {
    let token =
      req.headers.authorization || req.cookies.token || req.body.token;

    if (!token) {
      return res
        .status(400)
        .json({ status: 'error', message: 'Token not found' });
    }

    // Remove 'Bearer ' prefix if it exists
    if (token.startsWith('Bearer ')) {
      token = token.split(' ')[1];
    }

    jwt.verify(token, process.env.SECRET_KEY, (err, decoded) => {
      if (err) {
        return res
          .status(400)
          .json({ status: 'error', message: 'Invalid token' });
      }
      req.user = decoded;
      next();
    });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
};
export default auth;
