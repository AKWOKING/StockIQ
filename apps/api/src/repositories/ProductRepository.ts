import { Product } from '../types/product.js';
import { BaseRepository } from './BaseRepository.js';

export class ProductRepository extends BaseRepository<Product> {
  constructor() {
    super({
      tableName: 'products',
      defaultColumns: ['id', 'business_id', 'name', 'sku', 'price', 'created_at']
    });
  }

  async findBySku(sku: string): Promise<Product | null> {
    // Use the repository's findOneBy method, which will automatically include business_id context
    // This leverages the BaseRepository's automatic tenant isolation
    const products = await this.findAll({
      where: 'sku = $1',
      params: [sku],
      limit: 1
    });
    return products[0] || null;
  }
}