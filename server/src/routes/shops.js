import { Router } from 'express';
import { protect, allowRoles } from '../middleware/auth.js';
import { startAadhaar, verifyAadhaar, requestReview, myShop, createShop, updateShop, publicShops } from '../controllers/shopController.js';

const router = Router();
router.get('/public', publicShops);

// Everything below is for sellers only
router.use(protect, allowRoles('seller'));
router.post('/aadhaar/start', startAadhaar);
router.post('/aadhaar/verify', verifyAadhaar);
router.post('/aadhaar/review-request', requestReview);
router.get('/mine', myShop);
router.post('/', createShop);
router.patch('/mine', updateShop);
export default router;
