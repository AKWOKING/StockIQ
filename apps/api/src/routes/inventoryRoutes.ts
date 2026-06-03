import { Router } from 'express';
import {
  getStockForProduct,
  listInventory,
  createInventory,
  updateInventory,
  deleteInventory
} from '../controllers/inventoryController.js';
import { requireTenantContext } from '../middleware/tenantContext.js';

const router = Router();

// Apply tenant context middleware to all inventory routes
router.use(requireTenantContext());

// GET /api/inventory - List inventory for the current tenant
router.get('/', listInventory);

// GET /api/inventory/product/:productId - Get stock for a specific product
router.get('/product/:productId', getStockForProduct);

// POST /api/inventory - Create a new inventory record for the current tenant
router.post('/', createInventory);

// PUT /api/inventory/:id - Update an inventory record
router.put('/:id', updateInventory);

// DELETE /api/inventory/:id - Delete an inventory record
router.delete('/:id', deleteInventory);

export default router;