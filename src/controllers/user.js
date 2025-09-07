import bcrypt from 'bcryptjs';
import { getAvailablePlans, getUserData } from '../services/user.js';
import { userModel } from '../models/user.js';
import planModel from '../models/admin/Plan.js';
import { createSecretToken } from '../utils/SecretToken.js';
import project from '../models/project.js';
import candidate from '../models/candidate.js';
import interview from '../models/interview.js';
import s3 from '../utils/s3Config.js';
import Plan from '../models/admin/Plan.js';
import { send2FACode, sendVerificationEmail } from '../services/OTP.js';

/* eslint-disable no-undef */
// const JWTPHRASE = process.env.JWTPHRASE;

export const registerApi = async (req, res) => {
  try {
    const { name, email, password, confirmPassword, role } = req.body;

    if (!email || !name || !password || !confirmPassword) {
      return res
        .status(400)
        .json({ status: 'error', message: 'All fields are required' });
    }

    if (password.length < 8) {
      return res.status(400).json({
        status: 'error',
        message: 'Password must be at least 8 characters',
      });
    }

    if (password !== confirmPassword) {
      return res
        .status(400)
        .json({ status: 'error', message: 'Passwords do not match' });
    }

    const isEmailExist = await userModel.findOne({ email });
    if (isEmailExist) {
      return res
        .status(400)
        .json({ status: 'error', message: 'Email already in use' });
    }

    const user = await userModel.create({
      name,
      email,
      password,
      role,
    });

    // Send verification email
    sendVerificationEmail(user);

    // Generate JWT token (same as login)
    const token = createSecretToken({ id: user._id });

    const userData = await getUserData(user);
    res.status(201).json({
      status: 'success',
      data: {
        token,
        user: userData,
      },
      message: 'Registration successful. Please verify your email.',
    });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
};

export const loginApi = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        status: 'error',
        message: 'All fields are required',
      });
    }

    const user = await userModel.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid credentials',
      });
    }

    if (user.deletedAt) {
      return res.status(400).json({
        status: 'error',
        message: 'Account has been deleted',
      });
    }

    if (user.twoFactorEnabled) {
      // ✅ Use service
      await send2FACode(user._id);

      const tempToken = createSecretToken({ id: user._id, type: '2fa' }, '10m');

      return res.status(200).json({
        status: '2fa-required',
        message: '2FA code sent to your email',
        token: tempToken,
      });
    }

    // ✅ Normal login
    const token = createSecretToken({ id: user._id });
    const userData = await getUserData(user);

    res.status(201).json({
      status: 'success',
      data: {
        token,
        user: userData,
      },
      message: 'Login successful',
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      message: error.message,
    });
  }
};

export const forgetPasswordApi = async (req, res) => {
  try {
    const { email } = req.body;
    const emailWithoutQuotes = email.replace(/"/g, '').replace(/\s+/g, '');

    if (!email) {
      return res
        .status(400)
        .json({ status: 'error', message: 'Registered email is required' });
    }
    const user = await userModel.findOne({
      $or: [{ email: emailWithoutQuotes }],
    });

    if (!user) {
      return res
        .status(400)
        .json({ status: 'error', message: 'Invalid Credientials' });
    } else {
      res.status(201).json({
        status: 'success',
        message: 'User Found Sucessfully',
      });
    }
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
};

export const resetPasswordApi = async (req, res) => {
  try {
    const { password, confirmPassword, email } = req.body;

    if (!email || !password || !confirmPassword) {
      return res
        .status(400)
        .json({ status: 'error', message: 'All fields are required' });
    }

    if (password.length < 8) {
      return res
        .status(400)
        .json({ status: 'error', message: 'Password must be 8 characters' });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({
        status: 'error',
        message: 'Password and confirm password not match',
      });
    }
    await userModel.updateOne(
      { email },
      { password: bcrypt.hashSync(password, 10) }
    );
    res.status(200).json({
      status: 'success',
      message: 'Password reset successfully',
    });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
};

export const getUserbyId = async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        status: 'error',
        message: 'User Id is required',
      });
    }

    const user = await userModel.findById(userId);
    const userData = await getUserData(user);

    res.status(200).json({
      status: 'success',
      data: userData,
      message: 'Getting User Detail Success',
    });
  } catch (error) {
    console.error('Error in getting user details', error);
    res.status(500).json({ status: 'error', message: error });
  }
};

export const checkTokenIsValidApi = async (req, res) => {
  try {
    const { id } = req.user;

    let user = await userModel.findOne({ _id: id });

    if (!user) {
      user = await Admin.findOne({ _id: id });
    }

    const token = createSecretToken({ id: user._id });

    const userData = await getUserData(user);

    res.status(200).json({
      status: 'success',
      data: {
        valid: true, // ✅ Add this line
        token,
        user: userData,
      },
      message: 'Token is valid',
    });
  } catch (error) {
    console.error('Error checking token validity:', error);
    res.status(500).json({ status: 'error', message: 'Internal server error' });
  }
};

export const UserAutoLoginApi = async (req, res) => {
  try {
    const { id } = req.user;

    const user = await userModel.findById(id);
    if (!user) {
      return res.status(400).json({ status: 'error', message: 'Invalid user' });
    }

    const token = createSecretToken({ id: user._id });

    const userData = await getUserData(user);

    res.status(201).json({
      status: 'success',
      data: {
        token,
        user: userData,
      },
      message: 'Login successful',
    });
  } catch (error) {
    console.error('Error checking token validity:', error);
    res.status(500).json({ status: 'error', message: 'Internal server error' });
  }
};

export const deleteUserApi = async (req, res) => {
  try {
    const userId = req.params.id;

    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    await userModel.findByIdAndDelete(userId);

    res
      .status(200)
      .json({ status: 'success', message: 'User deleted successfully' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ message: 'Server error, unable to delete user' });
  }
};

export const getUserApi = async (req, res) => {
  try {
    const user = await userModel
      .findById(req.user.id)
      .select('-password') // Exclude password field from user
      .populate('planId'); // Populate planId

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.status(200).json({
      status: 'success',
      data: { user },
    });
  } catch (err) {
    console.error('Error fetching user:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

export const getDashboardDataApi = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get month parameter from request or use current month
    const monthFilter = req.query.month
      ? parseInt(req.query.month)
      : new Date().getMonth() + 1;
    const year = new Date().getFullYear();

    // Create date range for filtering
    const startDate = new Date(year, monthFilter - 1, 1);
    const endDate = new Date(year, monthFilter, 0);

    // Active Job Listings
    const activeJobListings = await project.countDocuments({
      createdBy: userId,
    });

    const interviewsScheduled = await interview.countDocuments({
      createdBy: userId,
      status: { $in: ['In-Review', 'Interview'] },
    });

    // Get direct counts for chart data with month filtering
    const inReviewCount = await candidate.countDocuments({
      createdBy: userId,
      status: 'In-Review',
      createdAt: { $gte: startDate, $lte: endDate },
    });

    const interviewCount = await candidate.countDocuments({
      createdBy: userId,
      status: 'Interview',
      createdAt: { $gte: startDate, $lte: endDate },
    });

    const rejectedCount = await candidate.countDocuments({
      createdBy: userId,
      status: { $in: ['Declined', 'Rejected'] },
      createdAt: { $gte: startDate, $lte: endDate },
    });

    // Candidates Evaluated
    const candidatesEvaluated = await candidate.countDocuments({
      createdBy: userId,
    });

    // Prepare chart data
    const chartData = {
      labels: ['Strong Fits', 'In Review', 'Rejected'],
      datasets: [
        {
          data: [interviewCount, inReviewCount, rejectedCount],
          backgroundColor: ['#2ECC71', '#F1C40F', '#E74C3C'],
          borderWidth: 1,
          hoverOffset: 4,
          cutout: '70%',
        },
      ],
    };

    // Use simpler approach for pending tasks
    const pendingTasks = await interview
      .find({
        createdBy: userId,
        status: { $in: ['In-Review', 'Interview'] },
      })
      .sort({ interviewDateTime: 1 })
      .limit(4)
      .lean();

    // Format pending tasks
    const formattedPendingTasks = await Promise.all(
      pendingTasks.map(async (task) => {
        // Try to get candidate info
        let candidateInfo = null;
        if (task.candidateId) {
          try {
            candidateInfo = await candidate.findById(task.candidateId).lean();
          } catch (err) {
            console.log(
              `Error finding candidate ${task.candidateId}: ${err.message}`
            );
          }
        }

        return {
          date: task.interviewDateTime
            ? new Date(task.interviewDateTime).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
              })
            : 'N/A',
          day: task.interviewDateTime
            ? new Date(task.interviewDateTime).getDate()
            : '',
          title: candidateInfo
            ? `Interview scheduled with ${candidateInfo.personalInfo?.fullName || 'Candidate'}`
            : 'Interview scheduled',
          role: candidateInfo?.jobTitle || 'Position',
          candidateName: candidateInfo?.personalInfo?.fullName || 'Candidate',
          contactInfo:
            candidateInfo?.personalInfo?.email || 'Contact not available',
          candidateId: task.candidateId,
        };
      })
    );

    // Get strong fit candidates
    const strongFitCandidates = await candidate
      .find({
        createdBy: userId,
        status: 'Interview', // Using Interview as Strong Fits
      })
      .limit(2)
      .lean();

    // Get recent activities
    const recentActivity = await candidate
      .find({ createdBy: userId })
      .sort({ createdAt: -1 })
      .limit(2)
      .lean();

    // Format recent activities
    const formattedRecentActivity = recentActivity.map((candidateDoc) => {
      return {
        message: `Reviewed candidate ${candidateDoc.personalInfo?.fullName || 'Unknown'}`,
        time: candidateDoc.createdAt
          ? formatTimeAgo(candidateDoc.createdAt)
          : 'Recently',
      };
    });

    // Return response
    return res.status(200).json({
      status: 'success',
      data: {
        stats: [
          {
            title: 'Active job listings',
            value: activeJobListings,
            change: '+8.26%',
            changeText: 'More Active listings for the job',
            positive: true,
          },
          {
            title: 'Interview Scheduled',
            value: interviewsScheduled,
            change: '-8.26%',
            changeText: 'Less Interviews Scheduled',
            positive: false,
          },
          {
            title: 'Candidates Evaluated',
            value: candidatesEvaluated,
            change: '+2.18%',
            changeText: 'More candidates evaluated',
            positive: true,
          },
          {
            title: 'Rejected Candidates',
            value: rejectedCount,
            change: '+3.06%',
            changeText: 'More rejection rate than usual',
            positive: false,
          },
        ],
        chartData: chartData,
        pendingTasks: formattedPendingTasks,
        candidates: strongFitCandidates.map((candidateDoc) => ({
          id: candidateDoc._id,
          name: candidateDoc.personalInfo?.fullName || 'Unknown',
          role: candidateDoc.jobTitle || 'Not specified',
          image: candidateDoc.pdfUrl || '/default-avatar.png',
        })),
        recentActivity: formattedRecentActivity,
        currentMonth: monthFilter, // Return the current month for UI sync
      },
      message: 'Dashboard data fetched successfully',
    });
  } catch (error) {
    console.error('Error in dashboard data:', error.stack);
    return res.status(400).json({
      status: 'error',
      message: error.message,
    });
  }
};

function formatTimeAgo(date) {
  if (!date) return 'Recently';

  const now = new Date();
  const diffInMs = now - new Date(date);
  const diffInMins = Math.floor(diffInMs / (1000 * 60));
  const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

  if (diffInMins < 1) {
    return 'Just now';
  } else if (diffInMins < 60) {
    return `${diffInMins} minute${diffInMins === 1 ? '' : 's'} ago`;
  } else if (diffInHours < 24) {
    return `${diffInHours} hour${diffInHours === 1 ? '' : 's'} ago`;
  } else if (diffInDays < 30) {
    return `${diffInDays} day${diffInDays === 1 ? '' : 's'} ago`;
  } else {
    // Format as date
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(date).toLocaleDateString(undefined, options);
  }
}

export const uploadProfilePicture = async (req, res) => {
  try {
    const { id } = req.body;
    if (!id) {
      return res.status(400).json({ message: 'user not found' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const file = req.file;
    const fileName = `profile-pictures/${id}-${file.originalname}`;

    const params = {
      Bucket: process.env.AWS_S3_BUCKET_NAME,
      Key: fileName,
      Body: file.buffer,
      ContentType: file.mimetype,
    };

    const s3Response = await s3.upload(params).promise();

    const updatedUser = await userModel.findByIdAndUpdate(
      id,
      { profilePicture: s3Response.Location },
      { new: true }
    );

    res.status(200).json({
      message: 'Profile picture uploaded successfully',
      profilePictureUrl: s3Response.Location,
      updatedUser,
    });
  } catch (error) {
    console.error('Profile picture upload error:', error);
    res.status(500).json({ message: 'Failed to upload profile picture' });
  }
};
export const updateProfile = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res
        .status(401)
        .json({ status: 'error', message: 'Unauthorized: User ID missing' });
    }

    const { name, number, phone, birthdate, gender, profilePicture, password } =
      req.body;

    const updateData = {
      ...(name && { name }),
      ...(number && { number }),
      ...(phone && { phone }),
      ...(birthdate && { birthdate }),
      ...(gender && { gender }),
      ...(profilePicture && { profilePicture }),
    };

    if (password && password !== '********') {
      updateData.password = password;
    }

    const updatedUser = await userModel
      .findByIdAndUpdate(userId, updateData, {
        new: true,
        runValidators: true,
      })
      .select('-password');

    if (!updatedUser) {
      return res
        .status(404)
        .json({ status: 'error', message: 'User not found' });
    }

    return res.status(200).json({
      status: 'success',
      message: 'Profile updated successfully',
      data: updatedUser,
    });
  } catch (error) {
    console.error('Update Profile Error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'An error occurred while updating profile',
    });
  }
};

export const deleteProfile = async (req, res) => {
  try {
    const { userId } = req.body;

    const userData = await userModel.findOne({ _id: userId });

    if (!userData) {
      return res.status(404).json({
        status: 'error',
        message: 'user not found',
      });
    }

    await userData.deleteOne();

    res.status(200).json({
      status: 'success',
      message: 'User Account deleted successfully',
      deletedUserId: userId,
    });
  } catch (error) {
    console.error('Error deleting interview:', error);
    res.status(500).json({
      status: 'error',
      message: error.message,
    });
  }
};

export async function getAvailablePlansApi(req, res) {
  try {
    const plans = await getAvailablePlans();
    return res.status(200).json(plans);
  } catch (err) {
    return res
      .status(500)
      .json({ error: err?.message || 'Failed to fetch available plans' });
  }
}

export const confirmPaymentSuccess = async (req, res) => {
  try {
    const { userId, planId } = req.body;

    if (!userId || !planId) {
      return res.status(400).json({ error: 'Missing userId or planId' });
    }

    // Check if user exists
    const userExists = await userModel.findById(userId);
    if (!userExists) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if plan exists
    const planExists = await planModel.findById(planId);
    if (!planExists) {
      return res.status(404).json({ error: 'Plan not found' });
    }

    // Update user
    const updatedUser = await userModel
      .findByIdAndUpdate(userId, { planId: planId }, { new: true })
      .populate('planId');

    // Remove sensitive data before sending user object
    const userToReturn = updatedUser.toObject();
    if (userToReturn.password) delete userToReturn.password;

    // Fetch plan details
    const planDetails = await planModel.findById(planId);

    return res.status(200).json({
      success: true,
      message: 'User subscription updated successfully',
      user: userToReturn,
      plan: planDetails,
    });
  } catch (err) {
    console.error('[Confirm Payment Success Error]', err);
    // More detailed error logging
    if (err.name === 'CastError') {
      console.error('Invalid ID format');
      return res.status(400).json({ error: 'Invalid ID format' });
    } else if (err.name === 'ValidationError') {
      console.error('Validation error:', err.message);
      return res
        .status(400)
        .json({ error: 'Validation error: ' + err.message });
    }
    return res.status(500).json({
      error: 'Failed to update user subscription',
      details: err.message,
    });
  }
};

export const startFreeTrial = async (req, res) => {
  try {
    const userId = req.params.userId;
    const { planId } = req.body;
    console.log(userId, 'useid');
    console.log(planId, 'planid');

    if (!planId) {
      return res.status(400).json({ message: 'Plan ID is required' });
    }

    // Check user
    const user = await userModel.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Already assigned a plan?
    if (user.planId) {
      return res.status(400).json({ message: 'Free trial already used' });
    }

    // Check if valid free plan
    const plan = await Plan.findOne({ _id: planId, isFree: true });
    if (!plan) {
      return res.status(404).json({ message: 'Free plan not found' });
    }

    // Assign the plan
    user.planId = planId;
    await user.save();

    return res.status(200).json({
      message: 'Free trial started successfully',
      user,
    });
  } catch (err) {
    console.error('startFreeTrial error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};
