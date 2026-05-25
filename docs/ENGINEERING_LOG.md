# StockIQ Engineering Log

This log documents key engineering decisions, milestones, and lessons learned during the development of StockIQ.

---

## Session 1: Sprint 2 - Database Setup & Migrations

**Date:** 2026-05-25  
**Engineers:** Development Team  
**Phase:** Phase A (Infrastructure), Sprint 2

### Objectives

1. Set up a local PostgreSQL database using Docker
2. Create the first database migration with foundational tables
3. Establish a migration runner for raw SQL migrations
4. Document the engineering journey

---

### 1. Monorepo Structure (Scaffold Complete)

StockIQ is built as a pnpm workspace monorepo with the following structure:

```
stockiq-monorepo/
├── apps/
│   ├── web/        # React + Vite + TypeScript frontend
│   └── api/        # Express + TypeScript backend
├── packages/
│   └── shared/     # Shared types and utilities
├── docker-compose.yml
└── pnpm-workspace.yaml
```

**Why Monorepo:** A monorepo was chosen to share types, utilities, and configurations between frontend and backend while maintaining clear separation of concerns.

---

### 2. Offline-First PWA Scaffolding

The frontend (`apps/web`) includes:

- **React 19** with TypeScript strict mode
- **Vite** for fast builds and HMR
- **Tailwind CSS** for utility-first styling
- **shadcn/ui** for accessible, customizable components
- **react-i18next** for bilingual support (English/French)
- **IndexedDB** via `idb` library for offline data persistence
- **Workbox** for PWA service worker generation

**Key Decision:** We chose IndexedDB over localStorage because IndexedDB supports larger datasets and structured queries, which is critical for offline inventory management.

---

### 3. PostgreSQL Docker Setup

To ensure consistent, reproducible database setups across the team, we chose to run PostgreSQL 16 in Docker:

**docker-compose.yml:**
```yaml
services:
  postgres:
    image: postgres:16
    container_name: stockiq-db
    restart: unless-stopped
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: stockiq
    ports:
      - "5432:5432"
    volumes:
      - stockiq_data:/var/lib/postgresql/data

volumes:
  stockiq_data:
```

**Why Docker for PostgreSQL:**
- Eliminates "works on my machine" issues
- One command to start/stop the database
- Named volume ensures data persists across container restarts
- Easy to reset by deleting the container

---

### 4. Raw SQL Migrations with node-postgres

After evaluating several migration tools (knex.js, db-migrate, prisma), we chose to write raw SQL migrations executed via `node-postgres`. This decision was driven by:

- **Full Control:** No abstraction layer means we know exactly what SQL runs.
- **Audit Trail:** Each migration is a versioned `.sql` file.
- **No ORM Bloat:** We avoid the overhead and complexity of an ORM.
- **Parameterized Queries:** Security is enforced via parameterized queries (no string concatenation).

**Migration Runner (`src/migrate.ts`):**
- Written in TypeScript with ESM support (`tsx`)
- Runs migrations in transactions (`BEGIN`/`COMMIT`)
- Tracks executed migrations in `_migrations` table
- Supports `up`, `down`, and `status` commands

**Usage:**
```bash
pnpm migrate:up      # Run pending migrations
pnpm migrate:down   # Rollback last migration
pnpm migrate:status # Show migration status
```

---

### 5. First Migration: `001_initial_schema.sql`

This migration creates the foundational tables:

**Table: `businesses`**
- Multi-tenant design (each business is isolated)
- `sector` and `subscription_tier` for business classification
- `settings` JSONB column for flexible configuration
- Automatic `updated_at` trigger

**Table: `users`**
- Foreign key to `businesses` (nullable for system admins)
- Role-based access control: `owner`, `manager`, `staff`, `accountant`
- Security fields: `failed_login_attempts`, `locked_until`
- `preferred_lang` for i18n (en/fr)

**Key Constraints:**
- UUID primary keys (via `uuid-ossp` extension)
- CHECK constraints on `role` and `subscription_tier`
- UNIQUE constraint on `email`
- Foreign key with `ON DELETE CASCADE`

---

### 6. Lessons Learned

#### 6.1 Switching to `tsx` for ESM TypeScript Execution

**Problem:** We initially attempted to run the migration script using `ts-node` with experimental ESM loaders:
```bash
node --loader ts-node/esm --experimental-specifier-resolution-node src/migrate.ts
```
This approach failed due to Node.js deprecation warnings and ESM loader complexities.

**Solution:** We switched to `tsx` (a modern TypeScript execution runner):
```bash
npm install --save-dev tsx
# Then:
node --import tsx src/migrate.ts
```

**Why tsx won:**
- No deprecated experimental flags
- Native ESM support out of the box
- Faster startup than ts-node
- Actively maintained

---

#### 6.2 Dotenv Configuration

**Problem:** The migration script failed with `[ERROR] DATABASE_URL environment variable is required` even though a `.env` file existed.

**Solution:** Explicitly import `dotenv/config` at the top of the migration script to load environment variables before use.

---

#### 6.3 SQL Syntax Discipline

**Problem:** An early draft of the migration placed a `subscription_tier` CHECK constraint inside the `users` table definition, which would have caused a runtime SQL error.

**Solution:** Careful review ensured constraints were placed in the correct table definitions. This highlights the importance of code review even for solo developers.

---

### 7. Next Steps

1. **Authentication Layer:** Implement JWT-based authentication with refresh tokens
2. **Additional Tables:** Add tables for products, categories, stock movements, sales, expenses
3. **Seed Data:** Create seed scripts for development and testing
4. **API Endpoints:** Build Express routes for user and business CRUD operations

---

### 8. Reference Commands

```bash
# Start PostgreSQL
docker-compose up -d

# Run migrations
cd apps/api
pnpm migrate:up

# Check migration status
pnpm migrate:status
```

---

*Last Updated: 2026-05-25*
