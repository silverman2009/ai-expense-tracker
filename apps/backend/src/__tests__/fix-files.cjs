const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname);

// 1. tool-registry.service.test.ts
fs.writeFileSync(path.join(dir, 'tool-registry.service.test.ts'), `import { jest } from '@jest/globals';
import { ToolRegistry } from '../application/services/tool-registry.service.js';
import type { ExpenseService } from '../application/services/expense.service.js';
import type { IncomeService } from '../application/services/income.service.js';
import type { BudgetService } from '../application/services/budget.service.js';
import type { Expense } from '../domain/entities/expense.entity.js';
import type { Income } from '../domain/entities/income.entity.js';
import type { Budget } from '../domain/entities/budget.entity.js';

function createMocks() {
  const expenseService = {
    createExpense: jest.fn(),
    updateExpense: jest.fn(),
    deleteExpense: jest.fn(),
    getAllExpenses: jest.fn(),
    searchExpenses: jest.fn(),
    getTotalExpenses: jest.fn(),
    getExpenseById: jest.fn(),
    getCategoryTotals: jest.fn(),
    getHighestExpenseCategory: jest.fn(),
    comparePeriods: jest.fn(),
  } as unknown as jest.Mocked<ExpenseService>;

  const incomeService = {
    createIncome: jest.fn(),
    getAllIncome: jest.fn(),
    getTotalIncome: jest.fn(),
  } as unknown as jest.Mocked<IncomeService>;

  const budgetService = {
    createBudget: jest.fn(),
    getRemainingBudget: jest.fn(),
    getAllBudgets: jest.fn(),
    getTotalBudget: jest.fn(),
    updateBudget: jest.fn(),
    deleteBudget: jest.fn(),
    getRemainingBudgetByCategory: jest.fn(),
  } as unknown as jest.Mocked<BudgetService>;

  return { expenseService, incomeService, budgetService };
}

const EXPECTED_TOOLS = [
  'createExpense',
  'updateExpense',
  'deleteExpense',
  'listExpenses',
  'createIncome',
  'listIncome',
  'searchTransactions',
  'calculateTotal',
  'comparePeriods',
  'findHighestExpenseCategory',
  'createBudget',
  'showRemainingBudget',
];

describe('ToolRegistry', () => {
  let expenseService: jest.Mocked<ExpenseService>;
  let incomeService: jest.Mocked<IncomeService>;
  let budgetService: jest.Mocked<BudgetService>;
  let registry: ToolRegistry;

  beforeEach(() => {
    ({ expenseService, incomeService, budgetService } = createMocks());
    registry = new ToolRegistry(expenseService, incomeService, budgetService);
  });

  describe('constructor', () => {
    it('throws for null or undefined dependencies', () => {
      expect(() => new ToolRegistry(null as any, incomeService, budgetService)).toThrow();
      expect(() => new ToolRegistry(expenseService, null as any, budgetService)).toThrow();
      expect(() => new ToolRegistry(expenseService, incomeService, null as any)).toThrow();
      expect(() => new ToolRegistry(undefined as any, incomeService, budgetService)).toThrow();
      expect(() => new ToolRegistry(expenseService, undefined as any, budgetService)).toThrow();
      expect(() => new ToolRegistry(expenseService, incomeService, undefined as any)).toThrow();
    });
  });

  describe('getAvailableTools()', () => {
    it('exposes all registered tools', () => {
      const tools = registry.getAvailableTools();
      for (const name of EXPECTED_TOOLS) {
        expect(tools).toContain(name);
      }
      expect(tools).toHaveLength(EXPECTED_TOOLS.length);
    });
  });

  describe('executeTool()', () => {
    it('returns success:false with a Persian error for an unknown tool', async () => {
      const result = await registry.executeTool('doesNotExist', {});
      expect(result.success).toBe(false);
      expect(result.error).toBe('ابزار "doesNotExist" یافت نشد');
    });

    it('wraps thrown errors as a failed result', async () => {
      expenseService.getHighestExpenseCategory.mockRejectedValue(new Error('خراب شد'));
      const result = await registry.executeTool('findHighestExpenseCategory', {});
      expect(result.success).toBe(false);
      expect(result.error).toBe('خراب شد');
    });

    it('maps unknown thrown values to the generic error message', async () => {
      expenseService.getHighestExpenseCategory.mockRejectedValue('not an error');
      const result = await registry.executeTool('findHighestExpenseCategory', {});
      expect(result.success).toBe(false);
      expect(result.error).toBe('خطای ناشناخته');
    });

    it('wraps successful tool output as { success: true, data }', async () => {
      const expense = { id: 1 } as unknown as Expense;
      expenseService.getAllExpenses.mockResolvedValue([expense]);
      const result = await registry.executeTool('listExpenses', {});
      expect(result).toEqual({ success: true, data: [expense] });
    });
  });

  describe('individual tool handlers', () => {
    it('createExpense maps args and passes through to the service', async () => {
      const expense = { id: 1 } as unknown as Expense;
      expenseService.createExpense.mockResolvedValue(expense);
      const result = await registry.executeTool('createExpense', {
        amount: 1000,
        category: 'غذا',
        description: 'ناهار',
        date: '2026-01-01T00:00:00.000Z',
      });
      expect(expenseService.createExpense).toHaveBeenCalledWith({
        amount: 1000,
        category: 'غذا',
        description: 'ناهار',
        date: '2026-01-01T00:00:00.000Z',
      });
      expect(result).toEqual({ success: true, data: expense });
    });

    it('createExpense converts date === "today" to today\\'s ISO string', async () => {
      expenseService.createExpense.mockResolvedValue({ id: 1 } as unknown as Expense);
      await registry.executeTool('createExpense', {
        amount: 1000,
        category: 'غذا',
        description: 'ناهار',
        date: 'today',
      });
      const dto = expenseService.createExpense.mock.calls[0][0];
      const todayPrefix = new Date().toISOString().split('T')[0];
      expect((dto.date as string).startsWith(todayPrefix)).toBe(true);
    });

    it('updateExpense forwards id and partial fields', async () => {
      await registry.executeTool('updateExpense', {
        id: 5,
        amount: 200,
        description: 'ویرایش',
      });
      expect(expenseService.updateExpense).toHaveBeenCalledWith(5, {
        amount: 200,
        category: undefined,
        description: 'ویرایش',
        date: undefined,
      });
    });

    it('deleteExpense forwards the id', async () => {
      expenseService.deleteExpense.mockResolvedValue(true);
      const result = await registry.executeTool('deleteExpense', { id: 9 });
      expect(expenseService.deleteExpense).toHaveBeenCalledWith(9);
      expect(result).toEqual({ success: true, data: true });
    });

    it('listExpenses calls getAllExpenses (filter args ignored)', async () => {
      expenseService.getAllExpenses.mockResolvedValue([]);
      await registry.executeTool('listExpenses', { category: 'غذا' });
      expect(expenseService.getAllExpenses).toHaveBeenCalled();
    });

    it('createIncome maps args and converts "today"', async () => {
      incomeService.createIncome.mockResolvedValue({ id: 1 } as unknown as Income);
      await registry.executeTool('createIncome', {
        amount: 5000,
        source: 'حقوق',
        description: 'حقوق',
        date: 'today',
      });
      const dto = incomeService.createIncome.mock.calls[0][0];
      const todayPrefix = new Date().toISOString().split('T')[0];
      expect((dto.date as string).startsWith(todayPrefix)).toBe(true);
    });

    it('listIncome calls getAllIncome', async () => {
      incomeService.getAllIncome.mockResolvedValue([]);
      await registry.executeTool('listIncome', {});
      expect(incomeService.getAllIncome).toHaveBeenCalled();
    });

    it('searchTransactions forwards the query', async () => {
      expenseService.searchExpenses.mockResolvedValue([]);
      await registry.executeTool('searchTransactions', { query: 'ناهار' });
      expect(expenseService.searchExpenses).toHaveBeenCalledWith('ناهار');
    });

    it('calculateTotal delegates to expense totals for type=expenses', async () => {
      expenseService.getTotalExpenses.mockResolvedValue(1234);
      const result = await registry.executeTool('calculateTotal', {
        type: 'expenses',
        startDate: '2026-01-01T00:00:00.000Z',
        endDate: '2026-01-31T00:00:00.000Z',
      });
      expect(expenseService.getTotalExpenses).toHaveBeenCalledWith(
        new Date('2026-01-01T00:00:00.000Z'),
        new Date('2026-01-31T00:00:00.000Z')
      );
      expect(result).toEqual({ success: true, data: 1234 });
    });

    it('calculateTotal delegates to income totals for type=income', async () => {
      incomeService.getTotalIncome.mockResolvedValue(50);
      await registry.executeTool('calculateTotal', { type: 'income' });
      expect(incomeService.getTotalIncome).toHaveBeenCalledWith(undefined, undefined);
    });

    it('calculateTotal fails for an unknown type', async () => {
      const result = await registry.executeTool('calculateTotal', { type: 'invalid' });
      expect(result.success).toBe(false);
      expect(result.error).toBe('نوع نامعتبر');
    });

    it('comparePeriods forwards the four parsed dates', async () => {
      expenseService.comparePeriods.mockResolvedValue({} as never);
      await registry.executeTool('comparePeriods', {
        period1Start: '2026-01-01T00:00:00.000Z',
        period1End: '2026-01-31T00:00:00.000Z',
        period2Start: '2026-02-01T00:00:00.000Z',
        period2End: '2026-02-28T00:00:00.000Z',
      });
      expect(expenseService.comparePeriods).toHaveBeenCalledWith(
        new Date('2026-01-01T00:00:00.000Z'),
        new Date('2026-01-31T00:00:00.000Z'),
        new Date('2026-02-01T00:00:00.000Z'),
        new Date('2026-02-28T00:00:00.000Z')
      );
    });

    it('findHighestExpenseCategory forwards to the service', async () => {
      expenseService.getHighestExpenseCategory.mockResolvedValue(null);
      const result = await registry.executeTool('findHighestExpenseCategory', {});
      expect(expenseService.getHighestExpenseCategory).toHaveBeenCalled();
      expect(result).toEqual({ success: true, data: null });
    });

    it('createBudget maps args and casts period', async () => {
      budgetService.createBudget.mockResolvedValue({ id: 1 } as unknown as Budget);
      await registry.executeTool('createBudget', {
        category: 'غذا',
        amount: 1000,
        period: 'monthly',
        startDate: '2026-01-01T00:00:00.000Z',
        endDate: '2026-01-31T00:00:00.000Z',
      });
      expect(budgetService.createBudget).toHaveBeenCalledWith({
        category: 'غذا',
        amount: 1000,
        period: 'monthly',
        startDate: '2026-01-01T00:00:00.000Z',
        endDate: '2026-01-31T00:00:00.000Z',
      });
    });

    it('showRemainingBudget forwards to the service', async () => {
      budgetService.getRemainingBudget.mockResolvedValue(250);
      const result = await registry.executeTool('showRemainingBudget', {});
      expect(budgetService.getRemainingBudget).toHaveBeenCalled();
      expect(result).toEqual({ success: true, data: 250 });
    });
  });
});
`);

// 2. openai-compatible.provider.test.ts
fs.writeFileSync(path.join(dir, 'openai-compatible.provider.test.ts'), `import { jest } from '@jest/globals';
import { OpenAICompatibleProvider } from '../infrastructure/ai/openai-compatible.provider.js';
import type { AIProviderConfig } from '@et/shared';

function makeConfig(overrides: Partial<AIProviderConfig> = {}): AIProviderConfig {
  return {
    provider: 'openai-compatible',
    apiKey: 'sk-test-key',
    baseUrl: 'https://api.example.com/v1',
    model: 'gpt-4o',
    isActive: true,
    ...overrides,
  };
}

interface FetchStub {
  ok?: boolean;
  status?: number;
  statusText?: string;
  body?: unknown;
}

function mockFetch(impl: (url: string, init?: RequestInit) => FetchStub | Promise<FetchStub>): jest.Mock {
  const fetchMock = jest.fn(async (url: any, init?: any) => {
    const stub = await impl(url as string, init as RequestInit);
    const text = typeof stub.body === 'string' ? stub.body : JSON.stringify(stub.body ?? '');
    return {
      ok: stub.ok ?? true,
      status: stub.status ?? 200,
      statusText: stub.statusText ?? 'OK',
      text: async () => text,
      json: async () => JSON.parse(text),
    } as Response;
  });
  return fetchMock;
}

describe('OpenAICompatibleProvider', () => {
  let provider: OpenAICompatibleProvider;
  let originalFetch: typeof global.fetch;

  beforeEach(() => {
    originalFetch = global.fetch;
    provider = new OpenAICompatibleProvider();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  describe('configure()', () => {
    it('stores the config so subsequent calls work', () => {
      provider.configure(makeConfig());
      global.fetch = mockFetch(() => ({ ok: true, body: '{"data":[]}' })) as unknown as typeof fetch;
      return expect(provider.testConnection()).resolves.toBe(true);
    });

    it('throws for invalid config (null or undefined)', () => {
      expect(() => provider.configure(null as any)).toThrow();
      expect(() => provider.configure(undefined as any)).toThrow();
    });
  });

  describe('testConnection()', () => {
    it('throws when not configured', async () => {
      await expect(provider.testConnection()).rejects.toThrow('Provider not configured');
    });

    it('returns true when the /models endpoint responds ok', async () => {
      provider.configure(makeConfig());
      global.fetch = mockFetch(() => ({ ok: true, body: '{}' })) as unknown as typeof fetch;
      await expect(provider.testConnection()).resolves.toBe(true);
    });

    it('returns false when the endpoint responds not ok', async () => {
      provider.configure(makeConfig());
      global.fetch = mockFetch(() => ({ ok: false, status: 401, body: '{}' })) as unknown as typeof fetch;
      await expect(provider.testConnection()).resolves.toBe(false);
    });

    it('targets the configured baseUrl', async () => {
      provider.configure(makeConfig({ baseUrl: 'https://custom.example.com/v1' }));
      const fetchMock = mockFetch(() => ({ ok: true, body: '{}' }));
      global.fetch = fetchMock as unknown as typeof fetch;
      await provider.testConnection();
      expect(fetchMock.mock.calls[0][0]).toBe('https://custom.example.com/v1/models');
    });

    it('falls back to the OpenAI default baseUrl when none is set', async () => {
      provider.configure(makeConfig({ baseUrl: undefined }));
      const fetchMock = mockFetch(() => ({ ok: true, body: '{}' }));
      global.fetch = fetchMock as unknown as typeof fetch;
      await provider.testConnection();
      expect(fetchMock.mock.calls[0][0]).toBe('https://api.openai.com/v1/models');
    });

    it('sends the Authorization header with the API key', async () => {
      provider.configure(makeConfig({ apiKey: 'sk-abc' }));
      const fetchMock = mockFetch(() => ({ ok: true, body: '{}' }));
      global.fetch = fetchMock as unknown as typeof fetch;
      await provider.testConnection();
      const init = fetchMock.mock.calls[0][1] as RequestInit;
      expect((init.headers as Record<string, string>).Authorization).toBe('Bearer sk-abc');
    });
  });

  describe('getModels()', () => {
    it('maps the provider models list to {id,name,provider}', async () => {
      provider.configure(makeConfig({ provider: 'openrouter' }));
      global.fetch = mockFetch(() => ({
        ok: true,
        body: JSON.stringify({ data: [{ id: 'gpt-4o' }, { id: 'llama3' }] }),
      })) as unknown as typeof fetch;
      const models = await provider.getModels();
      expect(models).toEqual([
        { id: 'gpt-4o', name: 'gpt-4o', provider: 'openrouter' },
        { id: 'llama3', name: 'llama3', provider: 'openrouter' },
      ]);
    });

    it('throws when the endpoint responds not ok', async () => {
      provider.configure(makeConfig());
      global.fetch = mockFetch(() => ({ ok: false, statusText: 'Unauthorized' })) as unknown as typeof fetch;
      await expect(provider.getModels()).rejects.toThrow('Failed to fetch models: Unauthorized');
    });

    it('throws when not configured', async () => {
      await expect(provider.getModels()).rejects.toThrow('Provider not configured');
    });

    it('throws when response is malformed JSON', async () => {
      provider.configure(makeConfig());
      global.fetch = mockFetch(() => ({ ok: true, body: 'not a valid json' })) as unknown as typeof fetch;
      await expect(provider.getModels()).rejects.toThrow();
    });
  });

  describe('generatePlan()', () => {
    it('parses a JSON execution plan from the model content', async () => {
      provider.configure(makeConfig());
      global.fetch = mockFetch(() => ({
        ok: true,
        body: JSON.stringify({
          choices: [{
            message: {
              content: JSON.stringify({
                intent: 'record_expense',
                tool: 'createExpense',
                arguments: { amount: 1000, category: 'غذا', description: 'ناهار', date: 'today' },
                confidence: 0.9,
              }),
            },
          }],
        }),
      })) as unknown as typeof fetch;
      const plan = await provider.generatePlan('یه هزینه ثبت کن', ['createExpense']);
      expect(plan).toEqual({
        intent: 'record_expense',
        tool: 'createExpense',
        arguments: { amount: 1000, category: 'غذا', description: 'ناهار', date: 'today' },
        confidence: 0.9,
      });
    });

    it('parses JSON embedded in a markdown code block', async () => {
      provider.configure(makeConfig());
      const json = JSON.stringify({ intent: 'x', tool: 'listExpenses', arguments: {}, confidence: 0.8 });
      global.fetch = mockFetch(() => ({
        ok: true,
        body: JSON.stringify({ choices: [{ message: { content: 'json\\n' + json + '\\n```' } }] }),
      })) as unknown as typeof fetch;
      const plan = await provider.generatePlan('list', ['listExpenses']);
      expect(plan.tool).toBe('listExpenses');
      expect(plan.confidence).toBe(0.8);
    });

    it('falls back to a zero-confidence unknown plan on unparseable content', async () => {
      provider.configure(makeConfig());
      global.fetch = mockFetch(() => ({
        ok: true,
        body: JSON.stringify({ choices: [{ message: { content: 'this is not json at all' } }] }),
      })) as unknown as typeof fetch;
      const plan = await provider.generatePlan('???', ['createExpense']);
      expect(plan).toEqual({ intent: 'Unknown', tool: 'unknown', arguments: {}, confidence: 0 });
    });

    it('throws when the request fails', async () => {
      provider.configure(makeConfig());
      global.fetch = mockFetch(() => ({ ok: false, statusText: 'Bad Request' })) as unknown as typeof fetch;
      await expect(provider.generatePlan('x', [])).rejects.toThrow('AI request failed: Bad Request');
    });

    it('throws when not configured', async () => {
      await expect(provider.generatePlan('x', [])).rejects.toThrow('Provider not configured');
    });
  });

  describe('generateResponse()', () => {
    it('returns the model content when the request succeeds', async () => {
      provider.configure(makeConfig());
      global.fetch = mockFetch(() => ({
        ok: true,
        body: JSON.stringify({ choices: [{ message: { content: 'هزینه با موفقیت ثبت شد.' } }] }),
      })) as unknown as typeof fetch;
      const plan = { intent: 'x', tool: 'createExpense', arguments: {}, confidence: 1 };
      const response = await provider.generateResponse('ثبت کن', plan, { ok: true });
      expect(response).toBe('هزینه با موفقیت ثبت شد.');
    });

    it('falls back to the Persian success message when the request fails', async () => {
      provider.configure(makeConfig());
      global.fetch = mockFetch(() => ({ ok: false, statusText: 'Server Error' })) as unknown as typeof fetch;
      const plan = { intent: 'x', tool: 'createExpense', arguments: {}, confidence: 1 };
      const response = await provider.generateResponse('ثبت کن', plan, {});
      expect(response).toBe('عملیات با موفقیت انجام شد.');
    });

    it('falls back to the default message when choices is empty', async () => {
      provider.configure(makeConfig());
      global.fetch = mockFetch(() => ({
        ok: true,
        body: JSON.stringify({ choices: [] }),
      })) as unknown as typeof fetch;
      const plan = { intent: 'x', tool: 'createExpense', arguments: {}, confidence: 1 };
      const response = await provider.generateResponse('test', plan, {});
      expect(response).toBe('عملیات با موفقیت انجام شد.');
    });

    it('throws when not configured', async () => {
      const plan = { intent: 'x', tool: 'createExpense', arguments: {}, confidence: 1 };
      await expect(provider.generateResponse('x', plan, {})).rejects.toThrow('Provider not configured');
    });
  });
});
`);

// 3. ai.service.test.ts - fix mock to work in ESM
// The issue: jest.mock() hoists above const mockCreate, making it undefined inside factory.
// Fix: use jest.fn() inside the factory, access via require() in tests.
fs.writeFileSync(path.join(dir, 'ai.service.test.ts'), `import { jest } from '@jest/globals';
import { AIService } from '../application/services/ai.service.js';
import type { ToolRegistry } from '../application/services/tool-registry.service.js';
import type { IAIConfigRepository } from '../domain/repositories/ai-config.repository.js';
import type { AIProviderConfig, ExecutionPlan, ToolExecutionResult } from '@et/shared';
import type { IAIProvider } from '../infrastructure/ai/ai-provider.interface.js';

jest.mock('../infrastructure/ai/ai-provider.factory.js', () => {
  const actual = jest.fn();
  return {
    __esModule: true,
    AIProviderFactory: {
      create: actual,
      register: jest.fn(),
      getSupportedTypes: jest.fn().mockReturnValue([]),
    },
    __mockCreate: actual,
  };
});

// Access the mock created inside the factory
const { __mockCreate: mockCreate } = require('../infrastructure/ai/ai-provider.factory.js') as {
  __mockCreate: jest.Mock;
};

function createMockProvider(): jest.Mocked<IAIProvider> {
  return {
    providerType: 'openai-compatible',
    configure: jest.fn(),
    testConnection: jest.fn(),
    getModels: jest.fn(),
    generatePlan: jest.fn(),
    generateResponse: jest.fn(),
  };
}

function makeConfig(overrides: Partial<AIProviderConfig> = {}): AIProviderConfig {
  return {
    provider: 'openai-compatible',
    apiKey: 'sk-test',
    baseUrl: 'https://api.example.com/v1',
    model: 'gpt-4o',
    isActive: true,
    ...overrides,
  };
}

function createMockToolRegistry(): jest.Mocked<ToolRegistry> {
  return {
    getAvailableTools: jest.fn().mockReturnValue(['createExpense']),
    executeTool: jest.fn(),
  } as unknown as jest.Mocked<ToolRegistry>;
}

function createMockConfigRepo(): jest.Mocked<IAIConfigRepository> {
  return {
    getActiveConfig: jest.fn(),
    saveConfig: jest.fn(),
    getConfig: jest.fn(),
    deleteConfig: jest.fn(),
    getAllConfigs: jest.fn(),
  } as unknown as jest.Mocked<IAIConfigRepository>;
}

describe('AIService', () => {
  let toolRegistry: jest.Mocked<ToolRegistry>;
  let configRepo: jest.Mocked<IAIConfigRepository>;
  let provider: jest.Mocked<IAIProvider>;

  beforeEach(() => {
    jest.clearAllMocks();
    toolRegistry = createMockToolRegistry();
    configRepo = createMockConfigRepo();
    provider = createMockProvider();
    mockCreate.mockReturnValue(provider);
  });

  describe('isConfigured()', () => {
    it('is false by default with no provider config', () => {
      const service = new AIService(toolRegistry, configRepo, null);
      expect(service.isConfigured()).toBe(false);
    });

    it('is true when constructed with a provider config', () => {
      const service = new AIService(toolRegistry, configRepo, makeConfig());
      expect(service.isConfigured()).toBe(true);
      expect(provider.configure).toHaveBeenCalled();
    });
  });

  describe('configureProvider()', () => {
    it('creates a provider and configures it', () => {
      const service = new AIService(toolRegistry, configRepo, null);
      service.configureProvider(makeConfig());
      expect(mockCreate).toHaveBeenCalledWith('openai-compatible');
      expect(provider.configure).toHaveBeenCalled();
      expect(service.isConfigured()).toBe(true);
    });
  });

  describe('loadConfig()', () => {
    it('loads config from the repository and configures the provider', async () => {
      const config = makeConfig();
      configRepo.getActiveConfig.mockResolvedValue(config);
      const service = new AIService(toolRegistry, configRepo, null);
      await service.loadConfig();
      expect(configRepo.getActiveConfig).toHaveBeenCalled();
      expect(service.isConfigured()).toBe(true);
    });

    it('does nothing when no active config exists', async () => {
      configRepo.getActiveConfig.mockResolvedValue(null);
      const service = new AIService(toolRegistry, configRepo, null);
      await service.loadConfig();
      expect(service.isConfigured()).toBe(false);
    });
  });

  describe('processRequest()', () => {
    it('returns a full AI assistant response', async () => {
      const plan: ExecutionPlan = {
        intent: 'record_expense',
        tool: 'createExpense',
        arguments: { amount: 1000 },
        confidence: 0.9,
      };
      provider.generatePlan.mockResolvedValue(plan);
      const executionResult: ToolExecutionResult = { success: true, data: { id: 1 } };
      toolRegistry.executeTool.mockResolvedValue(executionResult);
      provider.generateResponse.mockResolvedValue('هزینه ثبت شد.');
      const service = new AIService(toolRegistry, configRepo, makeConfig());
      const result = await service.processRequest('یه هزینه ثبت کن');
      expect(result.plan).toEqual(plan);
      expect(result.executedTool).toBe('createExpense');
      expect(result.executionResult).toEqual(executionResult);
      expect(result.responseMessage).toBe('هزینه ثبت شد.');
    });

    it('throws when the service is not configured', async () => {
      const service = new AIService(toolRegistry, configRepo, null);
      await expect(service.processRequest('test')).rejects.toThrow('تنظیمات هوش مصنوعی انجام نشده است');
    });

    it('handles errors thrown by provider.generatePlan()', async () => {
      const service = new AIService(toolRegistry, configRepo, makeConfig());
      provider.generatePlan.mockRejectedValue(new Error('Plan generation error'));
      await expect(service.processRequest('test')).rejects.toThrow('Plan generation error');
    });

    it('handles errors thrown by toolRegistry.executeTool()', async () => {
      const plan: ExecutionPlan = {
        intent: 'record_expense',
        tool: 'createExpense',
        arguments: { amount: 1000 },
        confidence: 0.9,
      };
      provider.generatePlan.mockResolvedValue(plan);
      toolRegistry.executeTool.mockRejectedValue(new Error('Tool execution error'));
      const service = new AIService(toolRegistry, configRepo, makeConfig());
      await expect(service.processRequest('test')).rejects.toThrow('Tool execution error');
    });

    it('handles errors thrown by provider.generateResponse()', async () => {
      const plan: ExecutionPlan = {
        intent: 'record_expense',
        tool: 'createExpense',
        arguments: { amount: 1000 },
        confidence: 0.9,
      };
      provider.generatePlan.mockResolvedValue(plan);
      const executionResult: ToolExecutionResult = { success: true, data: { id: 1 } };
      toolRegistry.executeTool.mockResolvedValue(executionResult);
      provider.generateResponse.mockRejectedValue(new Error('Response generation error'));
      const service = new AIService(toolRegistry, configRepo, makeConfig());
      await expect(service.processRequest('test')).rejects.toThrow('Response generation error');
    });
  });
});
`);

console.log('All 3 files written successfully');
