import { Router } from 'express';
import { protect, allowRoles } from '../middleware/auth.js';
import { createReport } from '../controllers/reportController.js';

const router = Router();
router.post('/', protect, allowRoles('customer'), createReport);
export default router;