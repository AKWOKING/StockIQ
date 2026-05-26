import { Router } from 'express';
import { listProducts, createProduct } from '../controllers/productController.js';
import { requireTenantContext } from '../middleware/tenantContext.js';

const router = Router();

// Apply tenant context middleware to all product routes
router.use(requireTenantContext());

// GET /api/products - List products for the current tenant
router.get('/', listProducts);

// POST /api/products - Create a new product for the current tenant
router.post('/', createProduct);

export default router;