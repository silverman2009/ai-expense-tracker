import {ExpenseService} from './expense.service.js';
import {IncomeService} from './income.service.js';
import {BudgetService} from './budget.service.js';
import type {ToolExecutionResult} from '@et/shared';

/**
 * Tool Registry
 *
 * Responsibility: Registers and executes all available tools.
 * Each tool is an independent function that performs a specific business operation.
 * The planner only knows tool names; this registry maps names to implementations.
 *
 * Dependencies: Application services (ExpenseService, IncomeService, BudgetService)
 *
 * Usage: Instantiated in the composition root. The AI Executor calls executeTool().
 * New tools can be added by registering them in the constructor.
 */
export class ToolRegistry {
    private tools: Map<string, (args: Record<string, unknown>) => Promise<unknown>> = new Map();

    constructor(
        private readonly expenseService: ExpenseService,
        private readonly incomeService: IncomeService,
        private readonly budgetService: BudgetService
    ) {
        this.registerTools();
    }

    /**
     * Returns all available tool names.
     */
    getAvailableTools(): string[] {
        return Array.from(this.tools.keys());
    }

    /**
     * Executes a tool by name with the given arguments.
     * @param toolName - Name of the tool to execute
     * @param args - Tool arguments
     * @returns Tool execution result
     */
    async executeTool(toolName: string, args: Record<string, unknown>): Promise<ToolExecutionResult> {
        const tool = this.tools.get(toolName);
        if (!tool) {
            return {
                success: false,
                error: `ابزار "${toolName}" یافت نشد`,
            };
        }

        try {
            const data = await tool(args);
            return {
                success: true,
                data,
            };
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'خطای ناشناخته',
            };
        }
    }

    private registerTools(): void {
        // Expense tools
        this.tools.set('createExpense', async (args) => {
            const date = args.date === 'today' ? new Date().toISOString() : (args.date as string);
            return this.expenseService.createExpense({
                amount: args.amount as number,
                category: args.category as string,
                description: args.description as string,
                date,
            });
        });

        this.tools.set('updateExpense', async (args) => {
            return this.expenseService.updateExpense(args.id as number, {
                amount: args.amount as number | undefined,
                category: args.category as string | undefined,
                description: args.description as string | undefined,
                date: args.date as string | undefined,
            });
        });

        this.tools.set('deleteExpense', async (args) => {
            return this.expenseService.deleteExpense(args.id as number);
        });

        this.tools.set('listExpenses', async (args) => {
            if (args.category || args.startDate || args.endDate) {
                // Filtered search - for now return all and let client filter
                return this.expenseService.getAllExpenses();
            }
            return this.expenseService.getAllExpenses();
        });

        // Income tools
        this.tools.set('createIncome', async (args) => {
            const date = args.date === 'today' ? new Date().toISOString() : (args.date as string);
            return this.incomeService.createIncome({
                amount: args.amount as number,
                source: args.source as string,
                description: args.description as string,
                date,
            });
        });

        this.tools.set('listIncome', async () => {
            return this.incomeService.getAllIncome();
        });

        // Search tools
        this.tools.set('searchTransactions', async (args) => {
            return this.expenseService.searchExpenses(args.query as string);
        });

        // Report tools
        this.tools.set('calculateTotal', async (args) => {
            const type = args.type as string;
            const startDate = args.startDate ? new Date(args.startDate as string) : undefined;
            // Set endDate to end of day (23:59:59.999) to include all expenses on that day
            let endDate: Date | undefined;
            if (args.endDate) {
                endDate = new Date(args.endDate as string);
                endDate.setHours(23, 59, 59, 999);
            }

            if (type === 'expenses') {
                return this.expenseService.getTotalExpenses(startDate, endDate);
            }
            if (type === 'income') {
                return this.incomeService.getTotalIncome(startDate, endDate);
            }
            throw new Error('نوع نامعتبر');
        });

        this.tools.set('comparePeriods', async (args) => {
            return this.expenseService.comparePeriods(
                new Date(args.period1Start as string),
                new Date(args.period1End as string),
                new Date(args.period2Start as string),
                new Date(args.period2End as string)
            );
        });

        // Analysis tools
        this.tools.set('calculateCategoryTotal', async (args) => {
            return this.expenseService.getTotalByCategory(args.category as string);
        });

        this.tools.set('getCategoryTotals', async () => {
            return this.expenseService.getCategoryTotals();
        });

        this.tools.set('findHighestExpenseCategory', async () => {
            return this.expenseService.getHighestExpenseCategory();
        });

        // Budget tools
        this.tools.set('createBudget', async (args) => {
            return this.budgetService.createBudget({
                category: args.category as string,
                amount: args.amount as number,
                period: args.period as 'monthly' | 'weekly' | 'yearly',
                startDate: args.startDate as string,
                endDate: args.endDate as string,
            });
        });

        this.tools.set('showRemainingBudget', async () => {
            return this.budgetService.getRemainingBudget();
        });
    }
}
