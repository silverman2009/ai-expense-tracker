import { DatabaseConnection } from './connection.js';
import { execSql } from './sqlite-helpers.js';

/**
 * Database Migration Script
 *
 * Responsibility: Creates the SQLite database schema on first run.
 * Ensures all required tables exist before the application starts.
 *
 * Dependencies: DatabaseConnection, sqlite3
 *
 * Usage: Run via `npm run db:migrate` or called on application startup.
 */
export async function runMigrations(): Promise<void> {
  const db = DatabaseConnection.getInstance();

  // Expenses table
  await execSql(db, `
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      amount INTEGER NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      date TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Income table
  await execSql(db, `
    CREATE TABLE IF NOT EXISTS income (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      amount INTEGER NOT NULL,
      source TEXT NOT NULL,
      description TEXT NOT NULL,
      date TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Budgets table
  await execSql(db, `
    CREATE TABLE IF NOT EXISTS budgets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL,
      amount INTEGER NOT NULL,
      period TEXT NOT NULL CHECK(period IN ('monthly', 'weekly', 'yearly')),
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // AI Provider Settings table
  await execSql(db, `
    CREATE TABLE IF NOT EXISTS ai_provider_settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      provider TEXT NOT NULL,
      api_key TEXT NOT NULL,
      base_url TEXT,
      model TEXT NOT NULL,
      temperature TEXT DEFAULT '0.7',
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Migration: add temperature column if it doesn't exist
  try {
    await execSql(db, `ALTER TABLE ai_provider_settings ADD COLUMN temperature TEXT DEFAULT '0.7'`);
  } catch {
    // Column probably already exists
  }

  // Create indexes for performance
  await execSql(db, `CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(date)`);
  await execSql(db, `CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category)`);
  await execSql(db, `CREATE INDEX IF NOT EXISTS idx_income_date ON income(date)`);
  await execSql(db, `CREATE INDEX IF NOT EXISTS idx_budgets_category ON budgets(category)`);

  console.log('Database migrations completed successfully.');
}

// Run migrations if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runMigrations().catch(console.error);
}
