import { Router } from 'express';
import {
  getJobs,
  getJobById,
  createJob,
  updateJob,
  deleteJob,
} from '../controllers/jobController.js';
import validateObjectId from '../middleware/validateObjectId.js';

const router = Router();

router.get('/', getJobs);
router.get('/:id', validateObjectId, getJobById);
router.post('/', createJob);
router.put('/:id', validateObjectId, updateJob);
router.delete('/:id', validateObjectId, deleteJob);

export default router;
