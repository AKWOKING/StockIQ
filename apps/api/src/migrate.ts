/**
 * Database Migration Runner
 *
 * Usage:
 *   pnpm migrate:up    - Run all pending migrations
 *   pnpm migrate:down  - Rollback last migration
 *   pnpm migrate status - Show migration status
 */

import 'dotenv/config';
import { Pool } from 'pg';
import { promises as fs } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function ensureMigrationsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      executed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

async function getExecutedMigrations() {
  const result = await pool.query('SELECT name FROM _migrations ORDER BY id');
  return result.rows.map(row => row.name);
}

async function runMigration(filename: string): Promise<boolean> {
  const sqlPath = join(__dirname, '..', 'migrations', filename);
  const sql = await fs.readFile(sqlPath, 'utf-8');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(sql);
    await client.query('INSERT INTO _migrations (name) VALUES ($1)', [filename]);
    await client.query('COMMIT');
    console.log(`[SUCCESS] Migrated: ${filename}`);
    return true;
  } catch (error) {
    await client.query('ROLLBACK');
    console.error(`[ERROR] Failed: ${filename}`);
    console.error(error);
    return false;
  } finally {
    client.release();
  }
}

async function status() {
  await ensureMigrationsTable();
  const executed = await getExecutedMigrations();

  const migrationDir = join(__dirname, '..', 'migrations');
  const files = await fs.readdir(migrationDir);
  const migrations = files.filter(f => f.endsWith('.sql')).sort();

  console.log('\nMigration Status:\n');
  for (const file of migrations) {
    const status = executed.includes(file) ? '[APPLIED]' : '[PENDING]';
    console.log(`  ${status}: ${file}`);
  }
  console.log('');
}

async function up() {
  await ensureMigrationsTable();
  const executed = await getExecutedMigrations();

  const migrationDir = join(__dirname, '..', 'migrations');
  const files = await fs.readdir(migrationDir);
  const migrations = files.filter(f => f.endsWith('.sql')).sort();

  const pending = migrations.filter(m => !executed.includes(m));

  if (pending.length === 0) {
    console.log('[INFO] All migrations are up to date.');
    return;
  }

  console.log(`\n[INFO] Running ${pending.length} migration(s)...\n`);

  for (const migration of pending) {
    const success = await runMigration(migration);
    if (!success) {
      console.error('\n[ERROR] Migration stopped due to error.');
      process.exit(1);
    }
  }

  console.log('\n[SUCCESS] All migrations completed successfully.\n');
}

async function down() {
  await ensureMigrationsTable();
  const executed = await getExecutedMigrations();

  if (executed.length === 0) {
    console.log('[INFO] No migrations to rollback.');
    return;
  }

  const lastMigration = executed[executed.length - 1];
  console.log(`\n[INFO] Rolling back: ${lastMigration}...\n`);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM _migrations WHERE name = $1', [lastMigration]);

    // Rollback specific migration (would need DOWN SQL in migration file for full rollback)
    console.log('[WARN] Note: Full rollback requires DOWN SQL in migration files.');
    console.log('[WARN] For now, only the migration record has been removed.');

    await client.query('COMMIT');
    console.log(`[SUCCESS] Rolled back: ${lastMigration}\n`);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('[ERROR] Rollback failed:', error);
    process.exit(1);
  } finally {
    client.release();
  }
}

// Main
async function main() {
  if (!process.env.DATABASE_URL) {
    console.error('[ERROR] DATABASE_URL environment variable is required');
    process.exit(1);
  }

  const command = process.argv[2] || 'status';

  try {
    switch (command) {
      case 'up':
        await up();
        break;
      case 'down':
        await down();
        break;
      case 'status':
        await status();
        break;
      default:
        console.log('Usage: pnpm migrate [up|down|status]');
        process.exit(1);
    }
  } catch (error) {
    console.error('[ERROR] Migration error:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

main();
