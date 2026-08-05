import type { Database } from 'sqlite3';
import { Budget } from '../../domain/entities/budget.entity.js';
import { IBudgetRepository } from '../../domain/repositories/budget.repository.js';
import { queryGet, queryAll, queryRun } from '../database/sqlite-helpers.js';

export class SqliteBudgetRepository implements IBudgetRepository {
  constructor(private readonly db: Database) {}

  async create(budget: Budget): Promise<Budget> {
    const result = await queryRun(
      this.db,
      'INSERT INTO budgets (category, amount, period, start_date, end_date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [budget.category, budget.amount, budget.period, budget.startDate.toISOString(), budget.endDate.toISOString(), budget.createdAt.toISOString(), budget.updatedAt.toISOString()]
    );

    const inserted = await queryGet<Record<string, unknown>>(this.db, 'SELECT * FROM budgets WHERE id = ?', [result.lastID]);
    if (!inserted) throw new Error('Failed to insert budget');
    return Budget.fromRow(this.mapRow(inserted));
  }

  async findById(id: number): Promise<Budget | null> {
    const row = await queryGet<Record<string, unknown>>(this.db, 'SELECT * FROM budgets WHERE id = ?', [id]);
    if (!row) return null;
    return Budget.fromRow(this.mapRow(row));
  }

  async findAll(): Promise<Budget[]> {
    const rows = await queryAll<Record<string, unknown>>(this.db, 'SELECT * FROM budgets ORDER BY created_at DESC');
    return rows.map((r) => Budget.fromRow(this.mapRow(r)));
  }

  async findByCategory(category: string): Promise<Budget[]> {
    const rows = await queryAll<Record<string, unknown>>(this.db, 'SELECT * FROM budgets WHERE category = ? ORDER BY created_at DESC', [category]);
    return rows.map((r) => Budget.fromRow(this.mapRow(r)));
  }

  async update(id: number, budget: Budget): Promise<Budget> {
    await queryRun(
      this.db,
      'UPDATE budgets SET category = ?, amount = ?, period = ?, start_date = ?, end_date = ?, updated_at = ? WHERE id = ?',
      [budget.category, budget.amount, budget.period, budget.startDate.toISOString(), budget.endDate.toISOString(), budget.updatedAt.toISOString(), id]
    );
    const updated = await queryGet<Record<string, unknown>>(this.db, 'SELECT * FROM budgets WHERE id = ?', [id]);
    if (!updated) throw new Error('Failed to update budget');
    return Budget.fromRow(this.mapRow(updated));
  }

  async delete(id: number): Promise<void> {
    await queryRun(this.db, 'DELETE FROM budgets WHERE id = ?', [id]);
  }

  async getTotalBudget(): Promise<number> {
    const row = await queryGet<{ total: number }>(this.db, 'SELECT COALESCE(SUM(amount), 0) as total FROM budgets');
    return row?.total ?? 0;
  }

  private mapRow(row: Record<string, unknown>): {
    id: number; category: string; amount: number; period: string; start_date: string; end_date: string; created_at: string; updated_at: string;
  } {
    return {
      id: row.id as number,
      category: row.category as string,
      amount: row.amount as number,
      period: row.period as string,
      start_date: row.start_date as string,
      end_date: row.end_date as string,
      created_at: row.created_at as string,
      updated_at: row.updated_at as string,
    };
  }
}
