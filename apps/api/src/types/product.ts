export interface Product {
  id: string;
  business_id: string;
  name: string;
  sku: string;
  price: number; // Price in XAF (CFA Franc)
  created_at: Date;
}