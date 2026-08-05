import type { Database } from 'sqlite3';
import { Income } from '../../domain/entities/income.entity.js';
import { IIncomeRepository } from '../../domain/repositories/income.repository.js';
import { queryGet, queryAll, queryRun } from '../database/sqlite-helpers.js';

export class SqliteIncomeRepository implements IIncomeRepository {
  constructor(private readonly db: Database) {}

  async create(income: Income): Promise<Income> {
    const result = await queryRun(
      this.db,
      'INSERT INTO income (amount, source, description, date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
      [income.amount, income.source, income.description, income.date.toISOString(), income.createdAt.toISOString(), income.updatedAt.toISOString()]
    );

    const inserted = await queryGet<Record<string, unknown>>(this.db, 'SELECT * FROM income WHERE id = ?', [result.lastID]);
    if (!inserted) throw new Error('Failed to insert income');
    return Income.fromRow(this.mapRow(inserted));
  }

  async findById(id: number): Promise<Income | null> {
    const row = await queryGet<Record<string, unknown>>(this.db, 'SELECT * FROM income WHERE id = ?', [id]);
    if (!row) return null;
    return Income.fromRow(this.mapRow(row));
  }

  async findAll(): Promise<Income[]> {
    const rows = await queryAll<Record<string, unknown>>(this.db, 'SELECT * FROM income ORDER BY date DESC');
    return rows.map((r) => Income.fromRow(this.mapRow(r)));
  }

  async findByDateRange(startDate: Date, endDate: Date): Promise<Income[]> {
    const rows = await queryAll<Record<string, unknown>>(this.db, 'SELECT * FROM income WHERE date >= ? AND date <= ? ORDER BY date DESC', [startDate.toISOString(), endDate.toISOString()]);
    return rows.map((r) => Income.fromRow(this.mapRow(r)));
  }

  async getTotalByDateRange(startDate: Date, endDate: Date): Promise<number> {
    const row = await queryGet<{ total: number }>(this.db, 'SELECT COALESCE(SUM(amount), 0) as total FROM income WHERE date >= ? AND date <= ?', [startDate.toISOString(), endDate.toISOString()]);
    return row?.total ?? 0;
  }

  async delete(id: number): Promise<boolean> {
    const result = await queryRun(this.db, 'DELETE FROM income WHERE id = ?', [id]);
    return result.changes > 0;
  }

  private mapRow(row: Record<string, unknown>): { id: number; amount: number; source: string; description: string; date: string; created_at: string; updated_at: string } {
    return {
      id: row.id as number,
      amount: row.amount as number,
      source: row.source as string,
      description: row.description as string,
      date: row.date as string,
      created_at: row.created_at as string,
      updated_at: row.updated_at as string,
    };
  }
}
