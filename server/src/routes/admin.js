import { Router } from 'express';
import { protect, allowRoles } from '../middleware/auth.js';
import {
  summary,
  listShops,
  setShopStatus,
  listAadhaarReviews,
  decideAadhaar,
  listOrders,
  reports,
} from '../controllers/adminController.js';
import { listReports, resolveReport, restoreProduct } from '../controllers/reportController.js';

const router = Router();
router.use(protect, allowRoles('admin'));
router.get('/summary', summary);
router.get('/shops', listShops);
router.patch('/shops/:id/status', setShopStatus);
router.get('/aadhaar-reviews', listAadhaarReviews);
router.patch('/users/:id/aadhaar', decideAadhaar);
router.get('/orders', listOrders);
router.get('/reports', reports);
router.get('/moderation', listReports);
router.patch('/moderation/:id', resolveReport);
router.patch('/moderation/products/:id/restore', restoreProduct);
export default router;