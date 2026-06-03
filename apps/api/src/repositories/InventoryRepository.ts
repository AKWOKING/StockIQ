import { InventoryItem } from '../types/inventory.js';
import { BaseRepository } from './BaseRepository.js';

export class InventoryRepository extends BaseRepository<InventoryItem> {
  constructor() {
    super({
      tableName: 'inventory',
      defaultColumns: ['id', 'business_id', 'product_id', 'warehouse_id', 'quantity', 'last_updated_at']
    });
  }

  async getStockForProduct(productId: string): Promise<InventoryItem | null> {
    const text = `
      SELECT id, business_id, product_id, warehouse_id, quantity, last_updated_at
      FROM inventory
      WHERE business_id = $1 AND product_id = $2
      ORDER BY last_updated_at DESC
      LIMIT 1
    `;
    const result = await this.query<InventoryItem>(text, [this.businessId, productId]);
    return result.rows[0] || null;
  }

  async findByProductId(productId: string): Promise<InventoryItem[]> {
    const text = `
      SELECT id, business_id, product_id, warehouse_id, quantity, last_updated_at
      FROM inventory
      WHERE business_id = $1 AND product_id = $2
      ORDER BY last_updated_at DESC
    `;
    const result = await this.query<InventoryItem>(text, [this.businessId, productId]);
    return result.rows;
  }
}