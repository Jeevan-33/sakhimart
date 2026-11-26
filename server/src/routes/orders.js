import { Router } from 'express';
import { protect, allowRoles } from '../middleware/auth.js';
import {
  placeOrder,
  myOrders,
  getOrder,
  sellerOrders,
  updateSubOrderStatus,
  sellerSummary,
} from '../controllers/orderController.js';

const router = Router();
router.use(protect);

// Seller (must be above '/:id')
router.get('/seller', allowRoles('seller'), sellerOrders);
router.get('/seller/summary', allowRoles('seller'), sellerSummary);
router.patch('/:orderId/sub-orders/:subId/status', allowRoles('seller'), updateSubOrderStatus);

// Customer
router.post('/', allowRoles('customer'), placeOrder);
router.get('/mine', allowRoles('customer'), myOrders);
router.get('/:id', allowRoles('customer'), getOrder);

export default router;