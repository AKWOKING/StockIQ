-- StockIQ Database Schema Migration 001: Foundational Tables
-- Description: Creates businesses and users tables
-- Date: 2026-05-25
-- Reference: SDLC Plan Section 3.2, Phase 4 Implementation Plan

BEGIN;

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- TABLE: businesses
-- ============================================
-- Stores business/organization information for multi-tenant inventory systems
CREATE TABLE IF NOT EXISTS businesses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  code VARCHAR(50) UNIQUE NOT NULL,       -- Short code for business identification
  sector VARCHAR(100) NOT NULL,            -- Industry sector (retail, manufacturing, etc.)
  subscription_tier VARCHAR(50) NOT NULL DEFAULT 'basic',  -- basic, standard, premium
  tax_id VARCHAR(100),                     -- Business tax identification
  phone VARCHAR(50),
  email VARCHAR(255),
  address TEXT,
  city VARCHAR(100),
  region VARCHAR(100),                     -- State/Province/Region
  country VARCHAR(100) DEFAULT 'Cameroon',
  currency VARCHAR(10) DEFAULT 'XAF',      -- ISO currency code
  settings JSONB DEFAULT '{}',             -- Business-specific settings
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

  -- Subscription tier validation
  CONSTRAINT chk_businesses_subscription_tier
    CHECK (subscription_tier IN ('basic', 'standard', 'premium'))
);

-- Index on code for quick lookups
CREATE INDEX IF NOT EXISTS idx_businesses_code ON businesses(code);

-- Index on is_active for filtering active businesses
CREATE INDEX IF NOT EXISTS idx_businesses_is_active ON businesses(is_active);

-- ============================================
-- TABLE: users
-- ============================================
-- Stores user account information with role-based access control
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID,                          -- NULL for system admins
  name VARCHAR(200) NOT NULL,                -- Full name
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,       -- bcrypt hash
  phone VARCHAR(50),
  role VARCHAR(50) NOT NULL DEFAULT 'staff', -- owner, manager, staff, accountant
  preferred_lang VARCHAR(10) DEFAULT 'en',   -- User language preference (en/fr)
  avatar_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  is_verified BOOLEAN DEFAULT FALSE,         -- Email verification status
  last_login_at TIMESTAMP WITH TIME ZONE,
  failed_login_attempts INTEGER DEFAULT 0,
  locked_until TIMESTAMP WITH TIME ZONE,     -- Account lockout for security
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

  -- Foreign key constraint to businesses
  CONSTRAINT fk_users_business
    FOREIGN KEY (business_id)
    REFERENCES businesses(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  -- Email must be unique per business
  CONSTRAINT uq_users_email
    UNIQUE (email),

  -- Role validation constraint
  CONSTRAINT chk_users_role
    CHECK (role IN ('owner', 'manager', 'staff', 'accountant')),

  -- Language validation
  CONSTRAINT chk_users_preferred_lang
    CHECK (preferred_lang IN ('en', 'fr'))
);

-- Index on business_id for quick user lookups by business
CREATE INDEX IF NOT EXISTS idx_users_business_id ON users(business_id);

-- Index on email for login lookups
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Index on role for role-based filtering
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- ============================================
-- TRIGGERS: Auto-update updated_at column
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to apply updated_at to businesses
CREATE TRIGGER trg_businesses_update_updated_at
  BEFORE UPDATE ON businesses
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Trigger to apply updated_at to users
CREATE TRIGGER trg_users_update_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

COMMIT;
