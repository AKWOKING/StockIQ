# ADR 001: Multi-Tenant Context Management

**Date:** 2026-05-25  
**Status:** Accepted  
**Deciders:** Development Team

## Context

StockIQ is designed as a multi-tenant SaaS application where multiple businesses (tenants) share the same infrastructure while maintaining data isolation. Each business has its own set of users, products, inventory, and transactions.

**Key Requirements:**
- Data isolation between businesses (critical security requirement)
- Support for users who may belong to multiple businesses
- Audit trail for compliance and debugging
- Efficient querying across tenant boundaries when needed (e.g., system admins)

## Decision

We will implement **database-level multi-tenancy** using the following strategy:

### 1. Tenant Identification
Every business record is identified by a UUID primary key in the `businesses` table. All tenant-specific tables (users, products, inventory, etc.) include a `business_id` foreign key.

### 2. Data Isolation Approach
- **Shared Database, Shared Schema**: All tenants share the same database and schema
- **Application-Level Isolation**: Every query must include `WHERE business_id = ?` filter
- **No Row-Level Security (RLS)**: We rely on application logic rather than PostgreSQL RLS for tenant isolation
- **Repository Pattern Enforcement**: All data access goes through base repository class that enforces tenant scoping

### 3. Tenant Context Propagation
- **AsyncLocalStorage**: Node.js AsyncLocalStorage provides request-scoped context without explicit parameter passing
- **Context Structure**: `{ businessId: UUID, businessCode: string, userId?: UUID }`
- **Fail-Closed Default**: Missing context throws error, preventing accidental data leakage

### 4. Request Flow
1. Request arrives with `business_code` (URL param, query string, or `x-business-code` header)
2. `tenantContextMiddleware` extracts and validates business code against database
3. Valid business UUID stored in AsyncLocalStorage for request lifetime
4. All repository queries automatically include `business_id` filter from context
5. Requests without valid tenant context receive 403 Forbidden

### 5. User Context
- Users have a `business_id` foreign key (nullable for system admins)
- API requests must include tenant context (via JWT claim or explicit header)
- Backend middleware validates tenant context before executing queries

### 6. Indexing Strategy
- All tenant-specific tables include an index on `business_id`
- Composite indexes include `business_id` as the leading column where applicable

## Consequences

### Positive
- **Simplicity**: Easier to deploy and maintain compared to separate databases per tenant
- **Cost-Effective**: Shared resources reduce infrastructure costs
- **Cross-Tenant Analytics**: System admins can query across all businesses when needed
- **Simplified Backups**: Single database backup captures all tenants
- **Prevented Data Leakage**: Repository pattern makes accidental cross-tenant queries impossible
- **No Implicit Trust**: AsyncLocalStorage prevents context bypass even in complex call chains

### Negative
- **Initial Complexity**: More upfront code to set up repository pattern and middleware
- **Learning Curve**: Developers must understand AsyncLocalStorage and context propagation
- **Noisy Neighbor**: One tenant's heavy usage could impact others (mitigated by rate limiting)

### Mitigation Strategies
1. **Repository Pattern**: BaseRepository automatically includes business_id in all queries - developers cannot forget
2. **Fail-Closed Design**: Missing context throws error rather than leaking data
3. **Testing**: Include tests that verify data isolation between tenants
4. **Audit Logging**: Log all queries with tenant context for forensic analysis
5. **Database Constraints**: Use foreign keys and CHECK constraints where possible

## Alternatives Considered

### Alternative 1: Separate Database per Tenant
Each business gets its own database instance.

**Pros:**
- Physical data isolation
- Easier to reason about security
- No risk of cross-tenant data leakage

**Cons:**
- Complex deployment and migration (N databases to manage)
- Higher infrastructure cost
- Difficult to run cross-tenant analytics

### Alternative 2: PostgreSQL Row-Level Security (RLS)
Use PostgreSQL's built-in RLS to enforce tenant isolation.

**Pros:**
- Enforcement at database level (cannot be bypassed by application bugs)
- Clear security boundary

**Cons:**
- More complex to manage and debug
- Requires careful handling of superuser roles
- Less portable if we ever switch databases

### Alternative 3: Separate Schema per Tenant
Each tenant gets their own schema within the same database.

**Pros:**
- Clear separation of concerns
- Easier to backup/restore individual tenants

**Cons:**
- Schema migrations become N× slower (must run on N schemas)
- More complex connection pooling
- Harder to maintain consistent schema across tenants

### Alternative 4: Explicit business_id Parameter Passing
Require all service methods to explicitly pass businessId to repositories.

**Pros:**
- Explicit is better than implicit (Python Zen)
- No async context complexity

**Cons:**
- Easy to forget a parameter
- BusinessId must be threaded through many layers of code
- More verbose, harder to maintain

**Why we chose AsyncLocalStorage + Repository Pattern:**
- Automatic context propagation - developers cannot "forget" tenant isolation
- BaseRepository enforces business_id at the lowest level
- Fail-closed: throws on missing context rather than leaking data
- Clean API: repository methods don't need explicit businessId parameter

## References

- Multi-Tenancy Architecture: https://learn.microsoft.com/en-us/azure/architecture/multitenant-architecture/
- PostgreSQL Row Security: https://www.postgresql.org/docs/current/ddl-rowsecurity.html
