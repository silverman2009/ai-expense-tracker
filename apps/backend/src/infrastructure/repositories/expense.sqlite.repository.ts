import type { Database } from 'sqlite3';
import { Expense } from '../../domain/entities/expense.entity.js';
import { IExpenseRepository } from '../../domain/repositories/expense.repository.js';
import { queryGet, queryAll, queryRun } from '../database/sqlite-helpers.js';

export class SqliteExpenseRepository implements IExpenseRepository {
  constructor(private readonly db: Database) {}

  async create(expense: Expense): Promise<Expense> {
    const result = await queryRun(
      this.db,
      'INSERT INTO expenses (amount, category, description, date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
      [
        expense.amount,
        expense.category,
        expense.description,
        expense.date.toISOString(),
        expense.createdAt.toISOString(),
        expense.updatedAt.toISOString(),
      ]
    );

    const inserted = await queryGet<Record<string, unknown>>(this.db, 'SELECT * FROM expenses WHERE id = ?', [
      result.lastID,
    ]);
    if (!inserted) throw new Error('Failed to insert expense');
    return Expense.fromRow(this.mapRow(inserted));
  }

  async findById(id: number): Promise<Expense | null> {
    const row = await queryGet<Record<string, unknown>>(this.db, 'SELECT * FROM expenses WHERE id = ?', [id]);
    if (!row) return null;
    return Expense.fromRow(this.mapRow(row));
  }

  async findAll(): Promise<Expense[]> {
    const rows = await queryAll<Record<string, unknown>>(this.db, 'SELECT * FROM expenses ORDER BY date DESC');
    return rows.map((r) => Expense.fromRow(this.mapRow(r)));
  }

  async update(id: number, expense: Expense): Promise<Expense | null> {
    const existing = await queryGet<Record<string, unknown>>(this.db, 'SELECT * FROM expenses WHERE id = ?', [id]);
    if (!existing) return null;

    await queryRun(
      this.db,
      'UPDATE expenses SET amount = ?, category = ?, description = ?, date = ?, updated_at = ? WHERE id = ?',
      [expense.amount, expense.category, expense.description, expense.date.toISOString(), new Date().toISOString(), id]
    );

    const updated = await queryGet<Record<string, unknown>>(this.db, 'SELECT * FROM expenses WHERE id = ?', [id]);
    if (!updated) throw new Error('Failed to update expense');
    return Expense.fromRow(this.mapRow(updated));
  }

  async delete(id: number): Promise<boolean> {
    const result = await queryRun(this.db, 'DELETE FROM expenses WHERE id = ?', [id]);
    return result.changes > 0;
  }

  async search(query: string): Promise<Expense[]> {
    const likeQuery = `%${query}%`;
    const rows = await queryAll<Record<string, unknown>>(this.db, 'SELECT * FROM expenses WHERE category LIKE ? OR description LIKE ? ORDER BY date DESC', [likeQuery, likeQuery]);
    return rows.map((r) => Expense.fromRow(this.mapRow(r)));
  }

     async findByDateRange(startDate: Date, endDate: Date): Promise<Expense[]> {
          console.log("S:::")
          console.log(startDate)
    const rows = await queryAll<Record<string, unknown>>(this.db, 'SELECT * FROM expenses WHERE date >= ? AND date <= ? ORDER BY date DESC', [startDate.toISOString(), endDate.toISOString()]);
       console.log(rows);
       return rows.map((r) => Expense.fromRow(this.mapRow(r)));
  }

  async getTotalByDateRange(startDate: Date, endDate: Date): Promise<number> {
    const row = await queryGet<{ total: number }>(this.db, 'SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE date >= ? AND date <= ?', [startDate.toISOString(), endDate.toISOString()]);
    return row?.total ?? 0;
  }

  async getCategoryTotals(): Promise<{ category: string; totalAmount: number; count: number }[]> {
    return queryAll<{ category: string; totalAmount: number; count: number }>(this.db, 'SELECT category, SUM(amount) as totalAmount, COUNT(*) as count FROM expenses GROUP BY category ORDER BY totalAmount DESC');
  }

  private mapRow(row: Record<string, unknown>): {
    id: number;
    amount: number;
    category: string;
    description: string;
    date: string;
    created_at: string;
    updated_at: string;
  } {
    return {
      id: row.id as number,
      amount: row.amount as number,
      category: row.category as string,
      description: row.description as string,
      date: row.date as string,
      created_at: row.created_at as string,
      updated_at: row.updated_at as string,
    };
  }
}
