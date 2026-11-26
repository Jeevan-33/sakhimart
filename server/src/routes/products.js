import { Router } from 'express';
import { protect, allowRoles } from '../middleware/auth.js';
import { listProducts, getProduct, myProducts, createProduct, updateProduct, deleteProduct } from '../controllers/productController.js';

const router = Router();
router.get('/', listProducts);                                              // public storefront
router.get('/mine', protect, allowRoles('seller'), myProducts);             // must be above '/:id'
router.get('/:id', getProduct);
router.post('/', protect, allowRoles('seller'), createProduct);
router.patch('/:id', protect, allowRoles('seller'), updateProduct);
router.delete('/:id', protect, allowRoles('seller'), deleteProduct);
export default router;
