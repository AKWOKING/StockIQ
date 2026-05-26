/**
 * Tenant Context Middleware
 *
 * Extracts tenant identification from the request, validates it against
 * the database, and sets up AsyncLocalStorage context for the request lifecycle.
 *
 * This middleware implements "fail-closed" behavior - requests without
 * valid tenant context are rejected with 403 Forbidden.
 */
import { NextFunction, Request, Response } from 'express';
import { runWithTenantContext } from '../lib/tenantContext.js';
import pool from '../lib/db.js';
import logger from '../lib/logger.js';

/**
 * Extract business_code from request (URL param, query, or header)
 */
function extractBusinessCode(req: Request): string | undefined {
  // Priority 1: URL parameter (e.g., /:businessCode/api/...)
  if (req.params.businessCode && typeof req.params.businessCode === 'string') {
    return req.params.businessCode;
  }

  // Priority 2: Query parameter (handle string[] case)
  const queryCode = req.query.businessCode || req.query.business_code;
  if (queryCode) {
    return Array.isArray(queryCode) ? (queryCode[0] as string) : (queryCode as string);
  }

  // Priority 3: Custom header
  const headerValue = req.headers['x-business-code'];
  if (headerValue) {
    return Array.isArray(headerValue) ? (headerValue[0] as string) : (headerValue as string);
  }

  return undefined;
}

/**
 * Resolve business code to business UUID from database
 */
async function resolveBusiness(code: string): Promise<{ id: string; code: string }> {
  const result = await pool.query<{ id: string; code: string }>(
    'SELECT id, code FROM businesses WHERE code = $1 AND is_active = TRUE',
    [code]
  );

  if (result.rows.length === 0) {
    throw new Error(`Business not found: ${code}`);
  }

  return { id: result.rows[0].id, code: result.rows[0].code };
}

/**
 * Tenant Context Middleware Factory
 *
 * Creates middleware that:
 * 1. Extracts business_code from request
 * 2. Validates business exists in database
 * 3. Sets AsyncLocalStorage context
 * 4. Returns 403 if validation fails
 */
export function tenantContextMiddleware() {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const businessCode = extractBusinessCode(req);

    // For routes that don't require tenant context (e.g., system admin endpoints)
    if (!businessCode) {
      // Allow request to continue without context
      // Repositories will need to handle this appropriately
      next();
      return;
    }

    try {
      const business = await resolveBusiness(businessCode);

      const context = {
        businessId: business.id,
        businessCode: business.code,
      };

      // Execute the request handlers with tenant context
      runWithTenantContext(context, () => {
        next();
      });
    } catch (error) {
      logger.error('[MIDDLEWARE] Tenant context resolution failed:', error);
      res.status(403).json({
        error: 'FORBIDDEN',
        message: 'Valid tenant context required',
      });
    }
  };
}

/**
 * Enforce tenant context middleware
 *
 * Similar to tenantContextMiddleware but REQUIRES tenant context.
 * Use this for routes that must have a tenant (most API routes).
 */
export function requireTenantContext() {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const businessCode = extractBusinessCode(req);

    if (!businessCode) {
      res.status(403).json({
        error: 'MISSING_TENANT',
        message: 'Business code is required (via URL param, query string, or x-business-code header)',
      });
      return;
    }

    try {
      const business = await resolveBusiness(businessCode);

      const context = {
        businessId: business.id,
        businessCode: business.code,
      };

      runWithTenantContext(context, () => {
        next();
      });
    } catch (error) {
      logger.error('[MIDDLEWARE] Tenant context resolution failed:', error);
      res.status(403).json({
        error: 'FORBIDDEN',
        message: 'Valid tenant context required',
      });
    }
  };
}
