import { mkdirSync } from 'fs';
import sqlite3 from 'sqlite3';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Database Connection Manager
 *
 * Responsibility: Manages the SQLite database connection lifecycle.
 * Provides a singleton Database instance (sqlite3).
 *
 * Dependencies: sqlite3
 *
 * Usage: Imported by repositories and migration scripts.
 * The connection is lazily initialized on first access.
 */
class DatabaseConnection {
  private static instance: sqlite3.Database | null = null;

  /**
   * Returns the singleton database connection.
   * Creates the connection on first call.
   */
  static getInstance(): sqlite3.Database {
    if (!DatabaseConnection.instance) {
      const dbPath = process.env.DATABASE_PATH || join(__dirname, '../../../data/app.db');
      const dbDir = dirname(dbPath);
      mkdirSync(dbDir, { recursive: true });
      DatabaseConnection.instance = new sqlite3.Database(dbPath, sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE);
    }
    return DatabaseConnection.instance;
  }

  /**
   * Closes the database connection.
   * Should be called on application shutdown.
   */
  static close(): void {
    if (DatabaseConnection.instance) {
      DatabaseConnection.instance.close();
      DatabaseConnection.instance = null;
    }
  }
}

export { DatabaseConnection };
