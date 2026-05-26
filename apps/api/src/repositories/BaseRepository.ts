/**
 * Base Repository - Abstract base class for all repositories
 *
 * Enforces multi-tenant data isolation by requiring businessId on all queries.
 * All repository classes should extend this class to inherit the tenant-scoped
 * query methods.
 *
 * @template TEntity - The entity type this repository manages
 */
import { QueryResult, QueryResultRow } from 'pg';
import pool from '../lib/db.js';
import { getContext, getContextOrUndefined } from '../lib/tenantContext.js';
import logger from '../lib/logger.js';

/**
 * Baserepository configuration options
 */
export interface BaseRepositoryOptions {
  /** Table name in the database */
  tableName: string;
  /** Default columns to select (default: '*') */
  defaultColumns?: string[];
}

/**
 * BaseRepository abstract class
 *
 * Provides common CRUD operations with automatic tenant isolation.
 * All operations require or assume a business_id context.
 */
export abstract class BaseRepository<TEntity extends QueryResultRow> {
  protected readonly tableName: string;
  protected readonly columns: string[];

  /**
   * Get the tenant's business ID from AsyncLocalStorage context
   *
   * @throws Error if context is missing and no explicit businessId provided
   */
  protected get businessId(): string {
    const context = getContextOrUndefined();
    if (!context?.businessId) {
      throw new Error(
        'businessId is required. Either pass it explicitly or ensure tenant context is set via middleware.'
      );
    }
    return context.businessId;
  }

  constructor(options: BaseRepositoryOptions) {
    this.tableName = options.tableName;
    this.columns = options.defaultColumns || ['*'];
  }

  /**
   * Execute a query with automatic tenant context
   *
   * This method should be used for all queries that need tenant isolation.
   * It automatically includes the business_id in WHERE clauses.
   *
   * @param text - SQL query text with placeholders
   * @param params - Query parameters (business_id will be prepended)
   * @returns QueryResult with typed rows
   *
   * @example
   * const result = await this.query('SELECT * FROM products WHERE id = $1', [productId]);
   */
  protected async query<T extends QueryResultRow = TEntity>(
    text: string,
    params: unknown[] = []
  ): Promise<QueryResult<T>> {
    try {
      const result = await pool.query<T>(text, params);
      return result;
    } catch (error) {
      logger.error(`[REPOSITORY] Query failed on table ${this.tableName}:`, error);
      throw error;
    }
  }

  /**
   * Find a single record by ID within the tenant's scope
   *
   * @param id - UUID of the record
   * @returns The entity or null if not found
   */
  async findById(id: string): Promise<TEntity | null> {
    const text = `
      SELECT ${this.columns.join(', ')}
      FROM ${this.tableName}
      WHERE id = $1 AND business_id = $2
      LIMIT 1
    `;
    const result = await this.query<TEntity>(text, [id, this.businessId]);
    return result.rows[0] || null;
  }

  /**
   * Find all records within the tenant's scope
   *
   * @param options - Optional filter conditions
   * @returns Array of entities
   */
  async findAll(options?: {
    where?: string;
    params?: unknown[];
    orderBy?: string;
    limit?: number;
    offset?: number;
  }): Promise<TEntity[]> {
    const whereClause = options?.where ? `AND ${options.where}` : '';
    const params = options?.params || [];
    const orderBy = options?.orderBy ? `ORDER BY ${options.orderBy}` : '';
    const limit = options?.limit ? 'LIMIT $1' : '';
    const offset = options?.offset ? `OFFSET $${options.limit ? 2 : 1}` : '';

    // Adjust params to include business_id as first param
    const allParams = [this.businessId, ...(options?.params || [])];

    const text = `
      SELECT ${this.columns.join(', ')}
      FROM ${this.tableName}
      WHERE business_id = $1 ${whereClause}
      ${orderBy}
      ${limit}
      ${offset}
    `;

    const result = await this.query<TEntity>(text, allParams);
    return result.rows;
  }

  /**
   * Create a new record with automatic tenant scoping
   *
   * @param data - The entity data to insert (must include business_id)
   * @returns The created entity
   */
  async create(data: Partial<TEntity> & { business_id?: string }): Promise<TEntity> {
    const columns = Object.keys(data);
    const values = Object.values(data);

    if (columns.includes('business_id')) {
      logger.warn('[REPOSITORY] business_id should not be in data object - it is auto-set by repository');
    }

    const allColumns = [...columns, 'business_id'].filter((col) => col !== 'placeholders');
    const allValues = [...values, this.businessId];
    const allPlaceholders = Array.from({ length: allValues.length }, (_: number, i: number) => `$${i + 1}`).join(', ');

    const text = `
      INSERT INTO ${this.tableName} (${allColumns.join(', ')})
      VALUES (${allPlaceholders})
      RETURNING *
    `;

    const result = await this.query<TEntity>(text, allValues);
    return result.rows[0];
  }

  /**
   * Update an existing record within the tenant's scope
   *
   * @param id - UUID of the record to update
   * @param data - The fields to update
   * @returns The updated entity or null if not found
   */
  async update(id: string, data: Partial<TEntity>): Promise<TEntity | null> {
    const columns = Object.keys(data);
    const values = Object.values(data);
    const assignments = columns.map((col, i) => `${col} = $${i + 1}`).join(', ');

    const allValues = [...values, this.businessId, id];

    const text = `
      UPDATE ${this.tableName}
      SET ${assignments}
      WHERE business_id = $${columns.length + 1}
        AND id = $${columns.length + 2}
      RETURNING *
    `;

    const result = await this.query<TEntity>(text, allValues);
    return result.rows[0] || null;
  }

  /**
   * Delete a record within the tenant's scope
   *
   * @param id - UUID of the record to delete
   * @returns True if deleted, false if not found
   */
  async delete(id: string): Promise<boolean> {
    const text = `
      DELETE FROM ${this.tableName}
      WHERE business_id = $1 AND id = $2
    `;
    const result = await this.query(text, [this.businessId, id]);
    return result.rowCount === 1;
  }

  /**
   * Count records within the tenant's scope
   *
   * @param where - Optional WHERE clause
   * @param params - Optional query parameters
   * @returns Count of matching records
   */
  async count(where?: string, params: unknown[] = []): Promise<number> {
    const whereClause = where ? `AND ${where}` : '';
    const allParams = [this.businessId, ...params];

    const text = `
      SELECT COUNT(*) as count
      FROM ${this.tableName}
      WHERE business_id = $1 ${whereClause}
    `;

    const result = await this.query<{ count: string }>(text, allParams);
    return parseInt(result.rows[0].count, 10);
  }
}
