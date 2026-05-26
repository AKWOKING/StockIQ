-- StockIQ Database Schema Migration 002: Products Table
-- Description: Creates products table for inventory management
-- Date: 2026-05-26

BEGIN;

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- TABLE: products
-- ============================================
-- Stores product information for inventory management
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL,           -- Foreign key to businesses table
  name VARCHAR(255) NOT NULL,          -- Product name
  sku VARCHAR(100) NOT NULL,           -- Stock Keeping Unit (unique per business)
  price DECIMAL(15, 4) NOT NULL,       -- Price in XAF (CFA Franc) with 4 decimal places
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

  -- Foreign key constraint to businesses
  CONSTRAINT fk_products_business
    FOREIGN KEY (business_id)
    REFERENCES businesses(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  -- SKU must be unique per business
  CONSTRAINT uq_products_business_sku
    UNIQUE (business_id, sku),

  -- Price validation (must be positive)
  CONSTRAINT chk_products_price_positive
    CHECK (price >= 0)
);

-- Index on business_id for quick product lookups by business
CREATE INDEX IF NOT EXISTS idx_products_business_id ON products(business_id);

-- Index on sku for quick lookups (combined with business_id in unique constraint above)
CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);

-- Index on name for product name search
CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);

COMMIT;