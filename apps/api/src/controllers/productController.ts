import { Request, Response, NextFunction } from 'express';
import { ProductRepository } from '../repositories/ProductRepository.js';
import { z } from 'zod';

const productRepository = new ProductRepository();

// Validation schema for creating a product
const createProductSchema = z.object({
  name: z.string().min(1, 'Product name is required'),
  sku: z.string().min(1, 'SKU is required'),
  price: z.number().nonnegative('Price must be a non-negative number'),
});

export async function listProducts(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // Get products for the current tenant (automatically scoped by BaseRepository)
    const products = await productRepository.findAll({
      orderBy: 'name',
    });

    res.status(200).json({
      success: true,
      data: products,
    });
  } catch (error) {
    next(error);
  }
}

export async function createProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // Validate request body
    const parsedBody = createProductSchema.parse(req.body);

    // Create product (tenant context automatically handled by repository)
    const product = await productRepository.create({
      ...parsedBody,
      // business_id will be automatically set by BaseRepository.create
    });

    res.status(201).json({
      success: true,
      data: product,
      message: 'Product created successfully',
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        error: 'VALIDATION_ERROR',
        message: 'Invalid input data',
        details: error.issues, // Fixed: use 'issues' instead of 'errors'
      });
    } else {
      next(error);
    }
  }
}