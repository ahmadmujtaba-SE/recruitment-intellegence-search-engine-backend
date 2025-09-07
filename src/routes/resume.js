// routes/resumeRoutes.js
import express from 'express';
import multer from 'multer';
import {
  uploadResumeApi,
  getAllCandidates,
  getCandidateById,
  getScreeningQuestionsApi,
  deleteCandidateApi,
  deleteSingleQuestionApi,
  getQuestionsbyIdApi,
  updateQuestionsApi,
  questionlimitcount,
  resumelimitcount,
} from '../controllers/resume.js';
import auth from '../middleware/auth.js';
import checkSubscriptionValidity from '../middleware/checkSubscriptionValidity.js';

const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB per file
  },
});

const router = express.Router();

// Change to upload.array to support multiple files
router.post(
  '/:projectId/upload',
  auth,
  checkSubscriptionValidity,
  upload.array('resumes', 10),
  uploadResumeApi
);
router.get('/all-candidates', auth, getAllCandidates);
router.get('/candidates/:id', getCandidateById);
router.post('/delete', deleteCandidateApi);
router.post('/get-all-questions', auth, checkSubscriptionValidity, getScreeningQuestionsApi);
router.post('/questions-delete', deleteSingleQuestionApi);
router.get('/questions/count', auth, questionlimitcount);
router.get('/get-questions-by-Id/:id' , getQuestionsbyIdApi);
router.post('/update-questions-api', auth, updateQuestionsApi);
router.get('/resumes/count', auth, resumelimitcount);

export default router;
