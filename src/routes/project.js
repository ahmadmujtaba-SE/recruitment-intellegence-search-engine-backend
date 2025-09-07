import express from 'express';
import {
  getAllProjectsApi,
  createProjectApi,
  getProjectByIdApi,
  updateProjectApi,
  deleteProjectApi,
  evaluatedCandidate,
  projectlimitcount,
} from '../controllers/project.js';
import auth from '../middleware/auth.js';
import checkSubscriptionValidity from '../middleware/checkSubscriptionValidity.js';

const router = express.Router();

router.get('/all', auth, getAllProjectsApi);
router.post('/create', auth, checkSubscriptionValidity, createProjectApi);
router.post('/get-project-by-id/', getProjectByIdApi);
router.post('/update-project', updateProjectApi);
router.post('/delete-project', deleteProjectApi);
router.post('/evaluted-candidates', evaluatedCandidate);
router.get('/projects/count', auth, projectlimitcount);

export default router;
