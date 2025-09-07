import express from 'express';
import {
  scheduleInterview,
  getAllInterviews,
  resumeStatus,
  uploadInterviewTranscript,
  transcriptDetails,
  deleteInterviewApi,
  DeclinedCandidate,
  countlimitcount,
  getProfileDetails,
  updateInterviewQuestions,
} from '../controllers/interview.js';
import auth from '../middleware/auth.js';
import checkSubscriptionValidity from '../middleware/checkSubscriptionValidity.js';

const router = express.Router();

router.post(
  '/interviews-schedule',
  auth,
  checkSubscriptionValidity,
  scheduleInterview
);
router.get('/all-interviews', auth, getAllInterviews);
router.post('/interviews-status', resumeStatus);
router.post(
  '/upload-interview-transcript',
  auth,
  checkSubscriptionValidity,
  uploadInterviewTranscript
);
router.get('/get-transcript-details/:id', transcriptDetails);
router.get('/get-profile-details/:id', getProfileDetails);
router.post('/delete-interview', deleteInterviewApi);
router.get('/rejected-candidate', auth, DeclinedCandidate);
router.get('/evaluation/count', auth, countlimitcount);
router.put('/update-questions/:interviewId', updateInterviewQuestions);


export default router;
