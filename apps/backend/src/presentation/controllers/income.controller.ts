import { Request, Response } from 'express';
import { IncomeService } from '../../application/services/income.service.js';

export class IncomeController {
  constructor(private readonly incomeService: IncomeService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    try {
      const income = await this.incomeService.createIncome(req.body);
      res.status(201).json({ success: true, data: income.toJSON() });
    } catch (error) {
      res.status(400).json({ success: false, error: error instanceof Error ? error.message : 'خطای نامشخص' });
    }
  };

  getAll = async (_req: Request, res: Response): Promise<void> => {
    try {
      const income = await this.incomeService.getAllIncome();
      res.json({ success: true, data: income.map((i) => i.toJSON()) });
    } catch (error) {
      res.status(500).json({ success: false, error: error instanceof Error ? error.message : 'خطای نامشخص' });
    }
  };

  delete = async (req: Request, res: Response): Promise<void> => {
    try {
      const deleted = await this.incomeService.deleteIncome(Number(req.params.id));
      if (!deleted) {
        res.status(404).json({ success: false, error: 'درآمد یافت نشد' });
        return;
      }
      res.json({ success: true, message: 'درآمد با موفقیت حذف شد' });
    } catch (error) {
      res.status(500).json({ success: false, error: error instanceof Error ? error.message : 'خطای نامشخص' });
    }
  };
}
