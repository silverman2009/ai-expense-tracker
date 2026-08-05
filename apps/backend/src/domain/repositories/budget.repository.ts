import { Budget } from '../entities/budget.entity.js';

/**
 * Budget Repository Interface
 *
 * Responsibility: Defines the contract for budget data access operations.
 * Abstracts database implementation from business logic.
 *
 * Dependencies: Budget entity
 *
 * Usage: Implemented by infrastructure layer.
 */
export interface IBudgetRepository {
  create(budget: Budget): Promise<Budget>;
  findById(id: number): Promise<Budget | null>;
  findAll(): Promise<Budget[]>;
  findByCategory(category: string): Promise<Budget[]>;
  update(id: number, budget: Budget): Promise<Budget>;
  delete(id: number): Promise<void>;
  getTotalBudget(): Promise<number>;
}
