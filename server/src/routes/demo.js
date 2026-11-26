import { Router } from 'express';
import { protect, allowRoles } from '../middleware/auth.js';

// Small routes to prove role protection works (test them in Postman). Remove later.
const router = Router();
router.get('/customer/ping', protect, allowRoles('customer'), (req, res) => res.json({ ok: true, area: 'customer' }));
router.get('/seller/ping', protect, allowRoles('seller'), (req, res) => res.json({ ok: true, area: 'seller' }));
router.get('/admin/ping', protect, allowRoles('admin'), (req, res) => res.json({ ok: true, area: 'admin' }));
export default router;
