import express from 'express';
import multer from 'multer';

import {
  registerApi,
  loginApi,
  forgetPasswordApi,
  resetPasswordApi,
  getUserbyId,
  deleteUserApi,
  checkTokenIsValidApi,
  UserAutoLoginApi,
  getDashboardDataApi,
  uploadProfilePicture,
  updateProfile,
  deleteProfile,
  getAvailablePlansApi,
  confirmPaymentSuccess,
  getUserApi
} from '../controllers/user.js';

const router = express.Router();
import auth from '../middleware/auth.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB file size limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, and GIF are allowed.'));
    }
  },
});

router.post('/signin', registerApi);
router.post('/auth/get-user-details', getUserbyId);
router.get('/user/delete/:id', deleteUserApi);
router.post('/login', loginApi);
router.post('/auth/register-user-api', registerApi);
router.post('/auth/forget-password', forgetPasswordApi);
router.post('/auth/reset-password', resetPasswordApi);
router.get('/auth/token-is-valid', auth, checkTokenIsValidApi);
router.post('/user-auto-login-api', auth, UserAutoLoginApi);
router.get('/overview',auth, getDashboardDataApi);
router.post(
  '/upload-profile-picture',
  upload.single('profilePicture'),
  uploadProfilePicture
);

router.put('/update-profile', auth, updateProfile);
router.post('/delete-profile', deleteProfile);
router.get('/available', getAvailablePlansApi);
router.post('/confirm-success', confirmPaymentSuccess);
router.get('/user', auth , getUserApi)

export default router;
