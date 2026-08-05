import { Income } from '../../domain/entities/income.entity.js';
import { IIncomeRepository } from '../../domain/repositories/income.repository.js';
import type { CreateIncomeDto } from '@et/shared';

/**
 * Income Service
 *
 * Responsibility: Orchestrates income-related business operations.
 */
export class IncomeService {
  constructor(private readonly incomeRepo: IIncomeRepository) {}

  async createIncome(dto: CreateIncomeDto): Promise<Income> {
    const income = new Income(
      null,
      dto.amount,
      dto.source,
      dto.description,
      new Date(dto.date)
    );
    return this.incomeRepo.create(income);
  }

  async getAllIncome(): Promise<Income[]> {
    return this.incomeRepo.findAll();
  }

  async getTotalIncome(startDate?: Date, endDate?: Date): Promise<number> {
    if (startDate && endDate) {
      return this.incomeRepo.getTotalByDateRange(startDate, endDate);
    }
    const all = await this.incomeRepo.findAll();
    return all.reduce((sum, i) => sum + i.amount, 0);
  }

  async deleteIncome(id: number): Promise<boolean> {
    return this.incomeRepo.delete(id);
  }
}
