import { Expense } from '../entities/expense.entity.js';

/**
 * Expense Repository Interface
 *
 * Responsibility: Defines the contract for expense data access operations.
 * This interface abstracts the database implementation from business logic.
 *
 * Dependencies: Expense entity
 *
 * Usage: Implemented by infrastructure layer (SQLite, or future databases).
 * Application services depend on this interface, not concrete implementations.
 */
export interface IExpenseRepository {
  /**
   * Creates a new expense record.
   * @param expense - The expense entity to persist
   * @returns The persisted expense with generated ID
   */
  create(expense: Expense): Promise<Expense>;

  /**
   * Finds an expense by its unique identifier.
   * @param id - The expense ID
   * @returns The expense entity or null if not found
   */
  findById(id: number): Promise<Expense | null>;

  /**
   * Retrieves all expenses, optionally filtered and sorted.
   * @returns Array of expense entities
   */
  findAll(): Promise<Expense[]>;

  /**
   * Updates an existing expense.
   * @param id - The expense ID
   * @param expense - The updated expense entity
   * @returns The updated expense or null if not found
   */
  update(id: number, expense: Expense): Promise<Expense | null>;

  /**
   * Deletes an expense by ID.
   * @param id - The expense ID
   * @returns True if deleted, false if not found
   */
  delete(id: number): Promise<boolean>;

  /**
   * Searches expenses by query string (category or description).
   * @param query - Search query
   * @returns Matching expense entities
   */
  search(query: string): Promise<Expense[]>;

  /**
   * Finds expenses within a date range.
   * @param startDate - Start date (inclusive)
   * @param endDate - End date (inclusive)
   * @returns Expenses within the date range
   */
  findByDateRange(startDate: Date, endDate: Date): Promise<Expense[]>;

  /**
   * Calculates total expenses within a date range.
   * @param startDate - Start date (inclusive)
   * @param endDate - End date (inclusive)
   * @returns Total amount
   */
  getTotalByDateRange(startDate: Date, endDate: Date): Promise<number>;

  /**
   * Groups expenses by category with totals.
   * @returns Array of category summaries
   */
  getCategoryTotals(): Promise<{ category: string; totalAmount: number; count: number }[]>;
}
