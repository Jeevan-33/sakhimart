import { Router } from 'express';
import { protect, allowRoles } from '../middleware/auth.js';
import { createReview, listProductReviews, myReviews } from '../controllers/reviewController.js';

const router = Router();
router.get('/product/:id', listProductReviews); // public
router.get('/mine', protect, allowRoles('customer'), myReviews);
router.post('/', protect, allowRoles('customer'), createReview);
export default router;