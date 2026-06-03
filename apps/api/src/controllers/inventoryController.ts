import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { InventoryService } from '../services/inventoryService.js';

// We'll initialize the service in the routes setup
let inventoryService: InventoryService;

// Initialize service with repository
export function initializeInventoryService(service: InventoryService) {
  inventoryService = service;
}

// Validation schema for creating an inventory record
const createInventorySchema = z.object({
  product_id: z.string().uuid('Invalid product ID'),
  warehouse_id: z.string().uuid('Invalid warehouse ID'),
  quantity: z.number().int().nonnegative('Quantity must be a non-negative integer'),
});

// Validation schema for updating an inventory record
const updateInventorySchema = z.object({
  quantity: z.number().int().nonnegative('Quantity must be a non-negative integer').optional(),
});

export async function getStockForProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { productId } = req.params as { productId: string };

    // Get stock for product using the service
    const inventoryItems = await inventoryService.getByProduct(parseInt(productId, 10));

    if (!inventoryItems || inventoryItems.length === 0) {
      res.status(404).json({
        success: false,
        error: 'NOT_FOUND',
        message: 'Inventory item not found for this product',
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: inventoryItems,
    });
  } catch (error) {
    next(error);
  }
}

export async function listInventory(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // Get inventory for the current tenant using the service
    const inventoryItems = await inventoryService.listAll();

    res.status(200).json({
      success: true,
      data: inventoryItems,
    });
  } catch (error) {
    next(error);
  }
}

export async function createInventory(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // Validate request body
    const parsedBody = createInventorySchema.parse(req.body);

    // Create inventory record using the service
    const inventoryItem = await inventoryService.addStock(
      parseInt(parsedBody.product_id as string, 10),
      parseInt(parsedBody.warehouse_id as string, 10),
      parsedBody.quantity
    );

    res.status(201).json({
      success: true,
      data: inventoryItem,
      message: 'Inventory record created successfully',
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        error: 'VALIDATION_ERROR',
        message: 'Invalid input data',
        details: error.issues,
      });
    } else {
      next(error);
    }
  }
}

export async function updateInventory(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params as { id: string };
    const parsedBody = updateInventorySchema.parse(req.body);

    // Update inventory record using the service
    const inventoryItem = await inventoryService.updateStock(parseInt(id, 10), parsedBody.quantity);

    if (!inventoryItem) {
      res.status(404).json({
        success: false,
        error: 'NOT_FOUND',
        message: 'Inventory record not found',
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: inventoryItem,
      message: 'Inventory record updated successfully',
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        error: 'VALIDATION_ERROR',
        message: 'Invalid input data',
        details: error.issues,
      });
    } else {
      next(error);
    }
  }
}

export async function deleteInventory(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params as { id: string };

    // Delete inventory record using the service
    const deleted = await inventoryService.delete(parseInt(id, 10));

    if (!deleted) {
      res.status(404).json({
        success: false,
        error: 'NOT_FOUND',
        message: 'Inventory record not found',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Inventory record deleted successfully',
    });
  } catch (error) {
    next(error);
  }
}