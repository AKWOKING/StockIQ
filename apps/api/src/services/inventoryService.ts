import { InventoryRepository } from '../repositories/InventoryRepository';
import { InventoryItem } from '../types/inventory';

export class InventoryService {
  private inventoryRepository: InventoryRepository;

  constructor(inventoryRepository: InventoryRepository) {
    this.inventoryRepository = inventoryRepository;
  }

  async listAll(): Promise<InventoryItem[]> {
    return await this.inventoryRepository.findAll();
  }

  async getByProduct(productId: string): Promise<InventoryItem[]> {
    return await this.inventoryRepository.findByProductId(productId);
  }

  async addStock(productId: string, warehouseId: string, quantity: number): Promise<InventoryItem> {
    // Business logic: Verify if the product exists in the system
    // This would typically involve checking with a Product service or repository
    // For now, we'll assume this check is done elsewhere or will be added later

    const inventoryItem = await this.inventoryRepository.create({
      product_id: productId,
      warehouse_id: warehouseId,
      quantity: quantity,
      last_updated_at: new Date()
    } as Omit<InventoryItem, 'id' | 'business_id'>);

    return inventoryItem;
  }

  async updateStock(id: string, quantity: number): Promise<InventoryItem | null> {
    const updatedItem = await this.inventoryRepository.update(id, { quantity, last_updated_at: new Date() });
    return updatedItem;
  }

  async delete(id: string): Promise<boolean> {
    return await this.inventoryRepository.delete(id);
  }
}