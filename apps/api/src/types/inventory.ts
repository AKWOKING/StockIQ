export interface InventoryItem {
  id: string;
  business_id: string;
  product_id: string;
  warehouse_id: string;
  quantity: number; // Quantity in stock
  last_updated_at: Date;
}