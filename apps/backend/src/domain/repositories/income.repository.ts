import { Income } from '../entities/income.entity.js';

/**
 * Income Repository Interface
 *
 * Responsibility: Defines the contract for income data access operations.
 * Abstracts database implementation from business logic.
 *
 * Dependencies: Income entity
 *
 * Usage: Implemented by infrastructure layer.
 */
export interface IIncomeRepository {
  create(income: Income): Promise<Income>;
  findById(id: number): Promise<Income | null>;
  findAll(): Promise<Income[]>;
  delete(id: number): Promise<boolean>;
  findByDateRange(startDate: Date, endDate: Date): Promise<Income[]>;
  getTotalByDateRange(startDate: Date, endDate: Date): Promise<number>;
}
