import express from 'express';
import request from 'supertest';
import sqlite3 from 'sqlite3';
import { execSql } from '../infrastructure/database/sqlite-helpers.js';
import { SqliteExpenseRepository } from '../infrastructure/repositories/expense.sqlite.repository.js';
import { SqliteIncomeRepository } from '../infrastructure/repositories/income.sqlite.repository.js';
import { SqliteBudgetRepository } from '../infrastructure/repositories/budget.sqlite.repository.js';
import { ExpenseService } from '../application/services/expense.service.js';
import { IncomeService } from '../application/services/income.service.js';
import { BudgetService } from '../application/services/budget.service.js';
import { ExpenseController } from '../presentation/controllers/expense.controller.js';
import { IncomeController } from '../presentation/controllers/income.controller.js';
import { BudgetController } from '../presentation/controllers/budget.controller.js';
import { DashboardController } from '../presentation/controllers/dashboard.controller.js';
import { createRoutes } from '../presentation/routes/index.js';

/* ------------------------------------------------------------------ */
/*  Helpers                                                           */
/* ------------------------------------------------------------------ */

async function createTestDb(): Promise<sqlite3.Database> {
  const db = new sqlite3.Database(':memory:');
  await execSql(db, `
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      amount INTEGER NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      date TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await execSql(db, `
    CREATE TABLE IF NOT EXISTS income (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      amount INTEGER NOT NULL,
      source TEXT NOT NULL,
      description TEXT NOT NULL,
      date TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await execSql(db, `
    CREATE TABLE IF NOT EXISTS budgets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL,
      amount INTEGER NOT NULL,
      period TEXT NOT NULL CHECK(period IN ('monthly', 'weekly', 'yearly')),
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await execSql(db, `CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(date)`);
  await execSql(db, `CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category)`);
  await execSql(db, `CREATE INDEX IF NOT EXISTS idx_income_date ON income(date)`);
  await execSql(db, `CREATE INDEX IF NOT EXISTS idx_budgets_category ON budgets(category)`);
  return db;
}

function createApp(db: sqlite3.Database) {
  const expenseRepo = new SqliteExpenseRepository(db);
  const incomeRepo = new SqliteIncomeRepository(db);
  const budgetRepo = new SqliteBudgetRepository(db);

  const expenseService = new ExpenseService(expenseRepo);
  const incomeService = new IncomeService(incomeRepo);
  const budgetService = new BudgetService(budgetRepo, expenseRepo);

  const expenseController = new ExpenseController(expenseService);
  const incomeController = new IncomeController(incomeService);
  const budgetController = new BudgetController(budgetService);
  const dashboardController = new DashboardController(expenseService, incomeService, budgetService);

  // AI controller stub — external API boundary, not under test.
  const aiController = {
    chat: (_req: any, res: any) => res.status(501).json({ success: false, error: 'Not under test' }),
    testConnection: (_req: any, res: any) => res.status(501).json({ success: false }),
    getModels: (_req: any, res: any) => res.status(501).json({ success: false }),
    getConfig: (_req: any, res: any) => res.status(501).json({ success: false }),
    saveConfig: (_req: any, res: any) => res.status(501).json({ success: false }),
  } as any;

  const app = express();
  app.use(express.json());
  app.use('/api', createRoutes(expenseController, incomeController, budgetController, aiController, dashboardController));
  return app;
}

/* ------------------------------------------------------------------ */
/*  Tests                                                             */
/* ------------------------------------------------------------------ */

describe('API Integration Tests', () => {
  let app: express.Express;
  let db: sqlite3.Database;

  beforeAll(async () => {
    db = await createTestDb();
    app = createApp(db);
  });

  afterAll((done) => {
    db.close(done);
  });

  afterEach(async () => {
    await execSql(db, 'DELETE FROM expenses');
    await execSql(db, 'DELETE FROM income');
    await execSql(db, 'DELETE FROM budgets');
  });

  // ================================================================
  //  Expense API
  // ================================================================
  describe('Expense API', () => {
    describe('POST /api/expenses', () => {
      it('creates an expense and returns 201', async () => {
        const res = await request(app)
          .post('/api/expenses')
          .send({ amount: 500, category: 'غذا', description: 'ناهار', date: '2026-07-01T00:00:00.000Z' });

        expect(res.status).toBe(201);
        expect(res.body.success).toBe(true);
        expect(res.body.data).toMatchObject({
          id: expect.any(Number),
          amount: 500,
          category: 'غذا',
          description: 'ناهار',
        });
      });

      it('returns 400 for zero amount', async () => {
        const res = await request(app)
          .post('/api/expenses')
          .send({ amount: 0, category: 'غذا', description: 'test', date: '2026-07-01T00:00:00.000Z' });

        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
      });

      it('returns 400 for missing category', async () => {
        const res = await request(app)
          .post('/api/expenses')
          .send({ amount: 100, description: 'test', date: '2026-07-01T00:00:00.000Z' });

        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
      });

      it('returns 400 for missing description', async () => {
        const res = await request(app)
          .post('/api/expenses')
          .send({ amount: 100, category: 'غذا', date: '2026-07-01T00:00:00.000Z' });

        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
      });

      it('returns 400 for negative amount', async () => {
        const res = await request(app)
          .post('/api/expenses')
          .send({ amount: -500, category: 'غذا', description: 'test', date: '2026-07-01T00:00:00.000Z' });

        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
      });
    });

    describe('GET /api/expenses', () => {
      it('returns empty array when no expenses exist', async () => {
        const res = await request(app).get('/api/expenses');

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data).toEqual([]);
      });

      it('returns all expenses', async () => {
        await request(app).post('/api/expenses').send({ amount: 100, category: 'حمل\u200Cونقل', description: 'تاکسی', date: '2026-07-01T00:00:00.000Z' });
        await request(app).post('/api/expenses').send({ amount: 200, category: 'غذا', description: 'شام', date: '2026-07-02T00:00:00.000Z' });

        const res = await request(app).get('/api/expenses');

        expect(res.status).toBe(200);
        expect(res.body.data).toHaveLength(2);
      });
    });

    describe('GET /api/expenses/:id', () => {
      it('returns an expense by id', async () => {
        const created = await request(app)
          .post('/api/expenses')
          .send({ amount: 50, category: 'تفریح', description: 'سینما', date: '2026-07-01T00:00:00.000Z' });

        const res = await request(app).get(`/api/expenses/${created.body.data.id}`);

        expect(res.status).toBe(200);
        expect(res.body.data.id).toBe(created.body.data.id);
        expect(res.body.data.amount).toBe(50);
      });

      it('returns 404 for non-existent expense', async () => {
        const res = await request(app).get('/api/expenses/99999');

        expect(res.status).toBe(404);
        expect(res.body.success).toBe(false);
      });
    });

    describe('PUT /api/expenses/:id', () => {
      it('updates an existing expense', async () => {
        const created = await request(app)
          .post('/api/expenses')
          .send({ amount: 100, category: 'غذا', description: 'کیک', date: '2026-07-01T00:00:00.000Z' });

        const res = await request(app)
          .put(`/api/expenses/${created.body.data.id}`)
          .send({ amount: 150, description: 'کیک تولد' });

        expect(res.status).toBe(200);
        expect(res.body.data.amount).toBe(150);
        expect(res.body.data.description).toBe('کیک تولد');
      });

      it('returns 404 when updating non-existent expense', async () => {
        const res = await request(app)
          .put('/api/expenses/99999')
          .send({ amount: 200 });

        expect(res.status).toBe(404);
      });
    });

    describe('DELETE /api/expenses/:id', () => {
      it('deletes an existing expense', async () => {
        const created = await request(app)
          .post('/api/expenses')
          .send({ amount: 75, category: 'سایر', description: 'خرید', date: '2026-07-01T00:00:00.000Z' });

        const res = await request(app).delete(`/api/expenses/${created.body.data.id}`);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);

        // Verify it's gone
        const getRes = await request(app).get(`/api/expenses/${created.body.data.id}`);
        expect(getRes.status).toBe(404);
      });

      it('returns 404 when deleting non-existent expense', async () => {
        const res = await request(app).delete('/api/expenses/99999');

        expect(res.status).toBe(404);
      });
    });

    describe('GET /api/expenses/search', () => {
      it('searches expenses by category', async () => {
        await request(app).post('/api/expenses').send({ amount: 100, category: 'غذا', description: 'پیتزا', date: '2026-07-01T00:00:00.000Z' });
        await request(app).post('/api/expenses').send({ amount: 200, category: 'حمل\u200Cونقل', description: 'اتوبوس', date: '2026-07-01T00:00:00.000Z' });

        const res = await request(app).get('/api/expenses/search?q=غذا');

        expect(res.status).toBe(200);
        expect(res.body.data).toHaveLength(1);
        expect(res.body.data[0].category).toBe('غذا');
      });

      it('searches expenses by description', async () => {
        await request(app).post('/api/expenses').send({ amount: 50, category: 'تفریح', description: 'کتاب', date: '2026-07-01T00:00:00.000Z' });

        const res = await request(app).get('/api/expenses/search?q=کتاب');

        expect(res.status).toBe(200);
        expect(res.body.data).toHaveLength(1);
      });

      it('returns 400 when query parameter is missing', async () => {
        const res = await request(app).get('/api/expenses/search');

        expect(res.status).toBe(400);
      });
    });

    describe('GET /api/expenses/categories', () => {
      it('returns category totals', async () => {
        await request(app).post('/api/expenses').send({ amount: 100, category: 'غذا', description: 'صبحانه', date: '2026-07-01T00:00:00.000Z' });
        await request(app).post('/api/expenses').send({ amount: 200, category: 'غذا', description: 'ناهار', date: '2026-07-01T00:00:00.000Z' });
        await request(app).post('/api/expenses').send({ amount: 50, category: 'حمل\u200Cونقل', description: 'تاکسی', date: '2026-07-01T00:00:00.000Z' });

        const res = await request(app).get('/api/expenses/categories');

        expect(res.status).toBe(200);
        expect(res.body.data).toHaveLength(2);
        expect(res.body.data[0].category).toBe('غذا');
        expect(res.body.data[0].totalAmount).toBe(300);
        expect(res.body.data[0].count).toBe(2);
      });
    });

    describe('POST /api/expenses/compare', () => {
      it('compares two date periods', async () => {
        await request(app).post('/api/expenses').send({ amount: 100, category: 'غذا', description: 'p1', date: '2026-07-10T00:00:00.000Z' });
        await request(app).post('/api/expenses').send({ amount: 300, category: 'غذا', description: 'p2', date: '2026-08-10T00:00:00.000Z' });

        const res = await request(app)
          .post('/api/expenses/compare')
          .send({
            period1Start: '2026-07-01T00:00:00.000Z',
            period1End: '2026-07-31T23:59:59.999Z',
            period2Start: '2026-08-01T00:00:00.000Z',
            period2End: '2026-08-31T23:59:59.999Z',
          });

        expect(res.status).toBe(200);
        expect(res.body.data.period1.totalExpenses).toBe(100);
        expect(res.body.data.period2.totalExpenses).toBe(300);
        expect(res.body.data.expenseDifference).toBe(-200);
      });
    });
  });

  // ================================================================
  //  Income API
  // ================================================================
  describe('Income API', () => {
    describe('POST /api/income', () => {
      it('creates income and returns 201', async () => {
        const res = await request(app)
          .post('/api/income')
          .send({ amount: 5000, source: 'حقوق', description: 'حقوق ماهانه', date: '2026-07-01T00:00:00.000Z' });

        expect(res.status).toBe(201);
        expect(res.body.success).toBe(true);
        expect(res.body.data).toMatchObject({
          id: expect.any(Number),
          amount: 5000,
          source: 'حقوق',
        });
      });

      it('returns 400 for zero amount', async () => {
        const res = await request(app)
          .post('/api/income')
          .send({ amount: 0, source: 'حقوق', description: 'test', date: '2026-07-01T00:00:00.000Z' });

        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
      });

      it('returns 400 for missing source', async () => {
        const res = await request(app)
          .post('/api/income')
          .send({ amount: 1000, description: 'test', date: '2026-07-01T00:00:00.000Z' });

        expect(res.status).toBe(400);
      });
    });

    describe('GET /api/income', () => {
      it('returns all income records', async () => {
        await request(app).post('/api/income').send({ amount: 5000, source: 'حقوق', description: 'ماهانه', date: '2026-07-01T00:00:00.000Z' });
        await request(app).post('/api/income').send({ amount: 1000, source: 'پروژه', description: 'فریلنسری', date: '2026-07-15T00:00:00.000Z' });

        const res = await request(app).get('/api/income');

        expect(res.status).toBe(200);
        expect(res.body.data).toHaveLength(2);
      });

      it('returns empty array when no income exists', async () => {
        const res = await request(app).get('/api/income');

        expect(res.status).toBe(200);
        expect(res.body.data).toEqual([]);
      });
    });
  });

  // ================================================================
  //  Budget API
  // ================================================================
  describe('Budget API', () => {
    describe('POST /api/budgets', () => {
      it('creates a budget and returns 201', async () => {
        const res = await request(app)
          .post('/api/budgets')
          .send({
            category: 'غذا',
            amount: 2000,
            period: 'monthly',
            startDate: '2026-07-01T00:00:00.000Z',
            endDate: '2026-07-31T23:59:59.999Z',
          });

        expect(res.status).toBe(201);
        expect(res.body.data).toMatchObject({
          id: expect.any(Number),
          category: 'غذا',
          amount: 2000,
          period: 'monthly',
        });
      });

      it('returns 400 for zero amount', async () => {
        const res = await request(app)
          .post('/api/budgets')
          .send({ category: 'غذا', amount: 0, period: 'monthly', startDate: '2026-07-01T00:00:00.000Z', endDate: '2026-07-31T23:59:59.999Z' });

        expect(res.status).toBe(400);
      });

      it('returns 400 for invalid period', async () => {
        const res = await request(app)
          .post('/api/budgets')
          .send({ category: 'غذا', amount: 1000, period: 'daily', startDate: '2026-07-01T00:00:00.000Z', endDate: '2026-07-31T23:59:59.999Z' });

        expect(res.status).toBe(400);
      });

      it('returns 400 when start date is after end date', async () => {
        const res = await request(app)
          .post('/api/budgets')
          .send({ category: 'غذا', amount: 1000, period: 'monthly', startDate: '2026-08-01T00:00:00.000Z', endDate: '2026-07-01T00:00:00.000Z' });

        expect(res.status).toBe(400);
      });
    });

    describe('GET /api/budgets', () => {
      it('returns all budgets', async () => {
        await request(app).post('/api/budgets').send({ category: 'غذا', amount: 2000, period: 'monthly', startDate: '2026-07-01T00:00:00.000Z', endDate: '2026-07-31T23:59:59.999Z' });
        await request(app).post('/api/budgets').send({ category: 'حمل\u200Cونقل', amount: 500, period: 'monthly', startDate: '2026-07-01T00:00:00.000Z', endDate: '2026-07-31T23:59:59.999Z' });

        const res = await request(app).get('/api/budgets');

        expect(res.status).toBe(200);
        expect(res.body.data).toHaveLength(2);
      });
    });

    describe('PUT /api/budgets/:id', () => {
      it('updates a budget', async () => {
        const created = await request(app)
          .post('/api/budgets')
          .send({ category: 'غذا', amount: 2000, period: 'monthly', startDate: '2026-07-01T00:00:00.000Z', endDate: '2026-07-31T23:59:59.999Z' });

        const res = await request(app)
          .put(`/api/budgets/${created.body.data.id}`)
          .send({ amount: 3000 });

        expect(res.status).toBe(200);
        expect(res.body.data.amount).toBe(3000);
      });

      it('returns 400 when updating non-existent budget', async () => {
        const res = await request(app)
          .put('/api/budgets/99999')
          .send({ amount: 1000 });

        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
      });
    });

    describe('DELETE /api/budgets/:id', () => {
      it('deletes a budget', async () => {
        const created = await request(app)
          .post('/api/budgets')
          .send({ category: 'غذا', amount: 2000, period: 'monthly', startDate: '2026-07-01T00:00:00.000Z', endDate: '2026-07-31T23:59:59.999Z' });

        const res = await request(app).delete(`/api/budgets/${created.body.data.id}`);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);

        const getRes = await request(app).get('/api/budgets');
        expect(getRes.body.data).toHaveLength(0);
      });
    });

    describe('GET /api/budgets/remaining', () => {
      it('calculates remaining budget per category', async () => {
        await request(app).post('/api/budgets').send({ category: 'غذا', amount: 5000, period: 'monthly', startDate: '2026-07-01T00:00:00.000Z', endDate: '2026-07-31T23:59:59.999Z' });
        await request(app).post('/api/expenses').send({ amount: 1500, category: 'غذا', description: 'خرید مواد غذایی', date: '2026-07-10T00:00:00.000Z' });

        const res = await request(app).get('/api/budgets/remaining');

        expect(res.status).toBe(200);
        expect(res.body.data['غذا']).toBe(3500);
      });
    });
  });

  // ================================================================
  //  Dashboard API
  // ================================================================
  describe('Dashboard API', () => {
    it('returns dashboard summary with correct totals', async () => {
      await request(app).post('/api/expenses').send({ amount: 1000, category: 'غذا', description: 'اقلام غذایی', date: '2026-07-01T00:00:00.000Z' });
      await request(app).post('/api/expenses').send({ amount: 500, category: 'حمل\u200Cونقل', description: 'تاکسی', date: '2026-07-02T00:00:00.000Z' });
      await request(app).post('/api/income').send({ amount: 10000, source: 'حقوق', description: 'حقوق ماهانه', date: '2026-07-01T00:00:00.000Z' });
      await request(app).post('/api/budgets').send({ category: 'غذا', amount: 3000, period: 'monthly', startDate: '2026-07-01T00:00:00.000Z', endDate: '2026-07-31T23:59:59.999Z' });

      const res = await request(app).get('/api/dashboard');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const data = res.body.data;
      expect(data.totalExpenses).toBe(1500);
      expect(data.totalIncome).toBe(10000);
      expect(data.highestExpenseCategory).toMatchObject({
        category: 'غذا',
        totalAmount: 1000,
        count: 1,
      });
      expect(data.recentTransactions).toBeInstanceOf(Array);
      expect(data.recentTransactions.length).toBeLessThanOrEqual(5);
    });

    it('returns empty dashboard when no data exists', async () => {
      const res = await request(app).get('/api/dashboard');

      expect(res.status).toBe(200);
      expect(res.body.data.totalExpenses).toBe(0);
      expect(res.body.data.totalIncome).toBe(0);
      expect(res.body.data.recentTransactions).toEqual([]);
    });
  });
});
