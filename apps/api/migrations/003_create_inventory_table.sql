-- StockIQ Database Schema Migration 003: Inventory and Warehouses Tables
-- Description: Creates warehouses and inventory tables for stock tracking
-- Date: 2026-05-27

BEGIN;

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- TABLE: warehouses
-- ============================================
-- Stores warehouse information for businesses
CREATE TABLE IF NOT EXISTS warehouses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL,           -- Foreign key to businesses table
  name VARCHAR(255) NOT NULL,          -- Warehouse name
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

  -- Foreign key constraint to businesses
  CONSTRAINT fk_warehouses_business
    FOREIGN KEY (business_id)
    REFERENCES businesses(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
);

-- Index on business_id for quick lookups by business
CREATE INDEX IF NOT EXISTS idx_warehouses_business_id ON warehouses(business_id);

-- ============================================
-- TABLE: inventory
-- ============================================
-- Tracks stock levels of products in warehouses per business
CREATE TABLE IF NOT EXISTS inventory (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL,           -- Foreign key to businesses table
  product_id UUID NOT NULL,            -- Foreign key to products table
  warehouse_id UUID NOT NULL,          -- Foreign key to warehouses table
  quantity INTEGER NOT NULL DEFAULT 0, -- Quantity in stock
  last_updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

  -- Foreign key constraints
  CONSTRAINT fk_inventory_business
    FOREIGN KEY (business_id)
    REFERENCES businesses(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  CONSTRAINT fk_inventory_product
    FOREIGN KEY (product_id)
    REFERENCES products(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  CONSTRAINT fk_inventory_warehouse
    FOREIGN KEY (warehouse_id)
    REFERENCES warehouses(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  -- Ensure one inventory record per product per warehouse per business
  CONSTRAINT uq_inventory_business_product_warehouse
    UNIQUE (business_id, product_id, warehouse_id),

  -- Quantity validation (non-negative)
  CONSTRAINT chk_inventory_quantity_non_negative
    CHECK (quantity >= 0)
);

-- Index on business_id and product_id for quick lookups by business and product
CREATE INDEX IF NOT EXISTS idx_inventory_business_product ON inventory(business_id, product_id);

-- Index on warehouse_id for warehouse-specific queries
CREATE INDEX IF NOT EXISTS idx_inventory_warehouse_id ON inventory(warehouse_id);

-- Index on last_updated_at for recent changes queries
CREATE INDEX IF NOT EXISTS idx_inventory_last_updated_at ON inventory(last_updated_at);

COMMIT;