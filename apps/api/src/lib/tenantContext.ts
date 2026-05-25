/**
 * AsyncLocalStorage-based Tenant Context
 *
 * Provides request-scoped tenant isolation using Node.js AsyncLocalStorage.
 * This ensures that tenant context flows through all asynchronous operations
 * without explicit parameter passing.
 *
 * @see https://nodejs.org/api/async_context.html
 */
import { AsyncLocalStorage } from 'async_hooks';
import { z } from 'zod';

/**
 * Tenant context schema - defines the structure of tenant identification
 */
export const tenantContextSchema = z.object({
  /** UUID of the business */
  businessId: z.string().uuid(),
  /** Business code used in URLs (e.g., 'acme-corp') */
  businessCode: z.string(),
  /** Optional user ID if authenticated */
  userId: z.string().uuid().optional(),
});

export type TenantContext = z.infer<typeof tenantContextSchema>;

/**
 * AsyncLocalStorage instance for tenant context
 *
 * This storage is scoped to the request lifecycle and automatically
 * propagates through promises, timers, and other async operations.
 */
const storage = new AsyncLocalStorage<TenantContext>();

/**
 * Get the current tenant context
 *
 * @throws Error if context is not set (fail-closed by default)
 * @returns The current tenant context
 */
export function getContext(): TenantContext {
  const context = storage.getStore();
  if (!context) {
    throw new Error('Tenant context not found. Ensure tenantContext middleware is registered.');
  }
  return context;
}

/**
 * Get the current tenant context or return undefined
 *
 * @returns The current tenant context or undefined if not set
 */
export function getContextOrUndefined(): TenantContext | undefined {
  return storage.getStore();
}

/**
 * Execute a callback with the given tenant context
 *
 * @param context - The tenant context to set
 * @param callback - The callback to execute with context
 * @returns The result of the callback
 */
export function runWithTenantContext<T>(context: TenantContext, callback: () => T): T {
  return storage.run(context, callback);
}
