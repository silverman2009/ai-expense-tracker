import { Request, Response } from 'express';
import { BudgetService } from '../../application/services/budget.service.js';

export class BudgetController {
  constructor(private readonly budgetService: BudgetService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    try {
      const budget = await this.budgetService.createBudget(req.body);
      res.status(201).json({ success: true, data: budget.toJSON() });
    } catch (error) {
      res.status(400).json({ success: false, error: error instanceof Error ? error.message : 'خطای نامشخص' });
    }
  };

  getAll = async (_req: Request, res: Response): Promise<void> => {
    try {
      const budgets = await this.budgetService.getAllBudgets();
      res.json({ success: true, data: budgets.map((b) => b.toJSON()) });
    } catch (error) {
      res.status(500).json({ success: false, error: error instanceof Error ? error.message : 'خطای نامشخص' });
    }
  };

  update = async (req: Request, res: Response): Promise<void> => {
    try {
      const budget = await this.budgetService.updateBudget(Number(req.params.id), req.body);
      res.json({ success: true, data: budget.toJSON() });
    } catch (error) {
      res.status(400).json({ success: false, error: error instanceof Error ? error.message : 'خطای نامشخص' });
    }
  };

  delete = async (req: Request, res: Response): Promise<void> => {
    try {
      await this.budgetService.deleteBudget(Number(req.params.id));
      res.json({ success: true, message: 'بودجه با موفقیت حذف شد' });
    } catch (error) {
      res.status(400).json({ success: false, error: error instanceof Error ? error.message : 'خطای نامشخص' });
    }
  };

  getRemaining = async (_req: Request, res: Response): Promise<void> => {
    try {
      const remaining = await this.budgetService.getRemainingBudgetByCategory();
      res.json({ success: true, data: remaining });
    } catch (error) {
      res.status(500).json({ success: false, error: error instanceof Error ? error.message : 'خطای نامشخص' });
    }
  };
}
