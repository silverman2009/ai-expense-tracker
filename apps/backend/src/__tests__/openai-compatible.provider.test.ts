import { jest } from '@jest/globals';
import { OpenAICompatibleProvider } from '../infrastructure/ai/openai-compatible.provider.js';
import type { AIProviderConfig, ExecutionPlan } from '@et/shared';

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

function jsonResponse(body: unknown, ok = true, statusText = 'OK'): Response {
  const textFn = async () => JSON.stringify(body);
  return { ok, status: ok ? 200 : 500, statusText, text: textFn } as unknown as Response;
}

function textResponse(text: string, ok = true, statusText = 'OK'): Response {
  const textFn = async () => text;
  return { ok, status: ok ? 200 : 500, statusText, text: textFn } as unknown as Response;
}

describe('OpenAICompatibleProvider', () => {
  let provider: OpenAICompatibleProvider;
  let fetchSpy: jest.SpiedFunction<typeof globalThis.fetch>;

  beforeEach(() => {
    jest.clearAllMocks();
    fetchSpy = jest.spyOn(globalThis, 'fetch');
    provider = new OpenAICompatibleProvider();
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  describe('providerType', () => {
    it('returns openai-compatible', () => {
      expect(provider.providerType).toBe('openai-compatible');
    });
  });

  describe('configure()', () => {
    it('sets config without throwing', () => {
      expect(() => provider.configure(makeConfig())).not.toThrow();
    });
  });

  describe('unconfigured state', () => {
    it('testConnection throws when not configured', async () => {
      await expect(provider.testConnection()).rejects.toThrow('Provider not configured');
    });

    it('getModels throws when not configured', async () => {
      await expect(provider.getModels()).rejects.toThrow('Provider not configured');
    });

    it('generatePlan throws when not configured', async () => {
      await expect(provider.generatePlan('test', [])).rejects.toThrow('Provider not configured');
    });

    it('generateResponse throws when not configured', async () => {
      const plan: ExecutionPlan = { intent: 'test', tool: 'test', arguments: {}, confidence: 1 };
      await expect(provider.generateResponse('test', plan, null)).rejects.toThrow('Provider not configured');
    });
  });

  describe('testConnection()', () => {
    it('returns true on 200 OK', async () => {
      provider.configure(makeConfig());
      fetchSpy.mockResolvedValue(jsonResponse({ data: [] }));

      const result = await provider.testConnection();
      expect(result).toBe(true);
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://api.example.com/v1/models',
        expect.objectContaining({ headers: { Authorization: 'Bearer sk-test-key' } }),
      );
    });

    it('returns false on non-200 status', async () => {
      provider.configure(makeConfig());
      fetchSpy.mockResolvedValue(jsonResponse({}, false, 'Unauthorized'));

      const result = await provider.testConnection();
      expect(result).toBe(false);
    });

    it('throws on network error', async () => {
      provider.configure(makeConfig());
      fetchSpy.mockRejectedValue(new TypeError('Failed to fetch'));

      await expect(provider.testConnection()).rejects.toThrow('Failed to fetch');
    });

    it('uses default base URL when baseUrl is omitted', async () => {
      provider.configure(makeConfig({ baseUrl: undefined }));
      fetchSpy.mockResolvedValue(jsonResponse({ data: [] }));

      await provider.testConnection();
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://api.openai.com/v1/models',
        expect.anything(),
      );
    });
  });

  describe('getModels()', () => {
    it('parses and returns model list', async () => {
      provider.configure(makeConfig());
      fetchSpy.mockResolvedValue(jsonResponse({
        data: [{ id: 'gpt-4o' }, { id: 'gpt-3.5-turbo' }],
      }));

      const models = await provider.getModels();
      expect(models).toEqual([
        { id: 'gpt-4o', name: 'gpt-4o', provider: 'openai-compatible' },
        { id: 'gpt-3.5-turbo', name: 'gpt-3.5-turbo', provider: 'openai-compatible' },
      ]);
    });

    it('throws on non-ok response', async () => {
      provider.configure(makeConfig());
      fetchSpy.mockResolvedValue(jsonResponse({}, false, 'Not Found'));

      await expect(provider.getModels()).rejects.toThrow('Failed to fetch models: Not Found');
    });

    it('throws on network error', async () => {
      provider.configure(makeConfig());
      fetchSpy.mockRejectedValue(new TypeError('Network error'));

      await expect(provider.getModels()).rejects.toThrow('Network error');
    });

    it('parses response wrapped in markdown code block via safeJsonParse', async () => {
      provider.configure(makeConfig());
      const wrappedBody = { data: [{ id: 'test-model' }] };
      fetchSpy.mockResolvedValue(
        textResponse('```json\n' + JSON.stringify(wrappedBody) + '\n```'),
      );

      const models = await provider.getModels();
      expect(models).toEqual([
        { id: 'test-model', name: 'test-model', provider: 'openai-compatible' },
      ]);
    });

    it('throws when response has no valid JSON', async () => {
      provider.configure(makeConfig());
      fetchSpy.mockResolvedValue(textResponse('not json at all'));

      await expect(provider.getModels()).rejects.toThrow('No valid JSON object found in response');
    });
  });

  describe('generatePlan()', () => {
    const planContent = JSON.stringify({
      intent: 'add expense',
      tool: 'createExpense',
      arguments: { amount: 50000 },
      confidence: 0.95,
    });

    it('returns parsed ExecutionPlan', async () => {
      provider.configure(makeConfig());
      fetchSpy.mockResolvedValue(jsonResponse({
        choices: [{ message: { content: planContent } }],
      }));

      const plan = await provider.generatePlan('50000 toman for food', ['createExpense']);
      expect(plan).toEqual({
        intent: 'add expense',
        tool: 'createExpense',
        arguments: { amount: 50000 },
        confidence: 0.95,
      });
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://api.example.com/v1/chat/completions',
        expect.objectContaining({ method: 'POST' }),
      );
    });

    it('throws on non-ok response', async () => {
      provider.configure(makeConfig());
      fetchSpy.mockResolvedValue(jsonResponse({}, false, 'Rate Limited'));

      await expect(provider.generatePlan('test', ['createExpense'])).rejects.toThrow('AI request failed: Rate Limited');
    });

    it('throws on network error', async () => {
      provider.configure(makeConfig());
      fetchSpy.mockRejectedValue(new TypeError('ECONNREFUSED'));

      await expect(provider.generatePlan('test', ['createExpense'])).rejects.toThrow('ECONNREFUSED');
    });

    it('falls back to parsePlan defaults when content is malformed', async () => {
      provider.configure(makeConfig());
      fetchSpy.mockResolvedValue(jsonResponse({
        choices: [{ message: { content: 'not a plan at all' } }],
      }));

      const plan = await provider.generatePlan('test', ['createExpense']);
      expect(plan).toEqual({
        intent: 'Unknown',
        tool: 'unknown',
        arguments: {},
        confidence: 0,
      });
    });

    it('extracts JSON from markdown-wrapped content', async () => {
      provider.configure(makeConfig());
      const inner = { intent: 'list', tool: 'listExpenses', arguments: {}, confidence: 0.8 };
      fetchSpy.mockResolvedValue(jsonResponse({
        choices: [{ message: { content: '```json\n' + JSON.stringify(inner) + '\n```' } }],
      }));

      const plan = await provider.generatePlan('show expenses', ['listExpenses']);
      expect(plan.tool).toBe('listExpenses');
      expect(plan.confidence).toBe(0.8);
    });

    it('returns empty defaults when content is empty string', async () => {
      provider.configure(makeConfig());
      fetchSpy.mockResolvedValue(jsonResponse({
        choices: [{ message: { content: '' } }],
      }));

      const plan = await provider.generatePlan('test', []);
      expect(plan).toEqual({
        intent: 'Unknown',
        tool: 'unknown',
        arguments: {},
        confidence: 0.5,
      });
    });
  });

  describe('generateResponse()', () => {
    const plan: ExecutionPlan = {
      intent: 'add expense',
      tool: 'createExpense',
      arguments: { amount: 50000 },
      confidence: 0.95,
    };
    const result = { success: true, data: { id: 1 } };

    it('returns AI-generated message', async () => {
      provider.configure(makeConfig());
      fetchSpy.mockResolvedValue(jsonResponse({
        choices: [{ message: { content: 'هزینه ثبت شد.' } }],
      }));

      const response = await provider.generateResponse('50k food', plan, result);
      expect(response).toBe('هزینه ثبت شد.');
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://api.example.com/v1/chat/completions',
        expect.objectContaining({ method: 'POST' }),
      );
    });

    it('returns fallback Persian message on HTTP error', async () => {
      provider.configure(makeConfig());
      fetchSpy.mockResolvedValue(jsonResponse({}, false, 'Internal Server Error'));

      const response = await provider.generateResponse('test', plan, result);
      expect(response).toBe('عملیات با موفقیت انجام شد.');
    });

    it('returns fallback when content is empty', async () => {
      provider.configure(makeConfig());
      fetchSpy.mockResolvedValue(jsonResponse({
        choices: [{ message: { content: '' } }],
      }));

      const response = await provider.generateResponse('test', plan, result);
      expect(response).toBe('عملیات با موفقیت انجام شد.');
    });

    it('returns fallback when choices array is empty', async () => {
      provider.configure(makeConfig());
      fetchSpy.mockResolvedValue(jsonResponse({ choices: [] }));

      const response = await provider.generateResponse('test', plan, result);
      expect(response).toBe('عملیات با موفقیت انجام شد.');
    });

    it('throws on network error', async () => {
      provider.configure(makeConfig());
      fetchSpy.mockRejectedValue(new TypeError('Failed to fetch'));

      await expect(provider.generateResponse('test', plan, result)).rejects.toThrow('Failed to fetch');
    });

    it('uses default base URL when baseUrl is omitted', async () => {
      provider.configure(makeConfig({ baseUrl: undefined }));
      fetchSpy.mockResolvedValue(jsonResponse({
        choices: [{ message: { content: 'ok' } }],
      }));

      await provider.generateResponse('test', plan, result);
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://api.openai.com/v1/chat/completions',
        expect.anything(),
      );
    });
  });

  describe('parsePlan (via generatePlan)', () => {
    it('handles content with extra text before JSON', async () => {
      provider.configure(makeConfig());
      fetchSpy.mockResolvedValue(jsonResponse({
        choices: [{
          message: {
            content: 'Here is the plan:\n{"intent":"search","tool":"searchTransactions","arguments":{"query":"lunch"},"confidence":0.9}',
          },
        }],
      }));

      const plan = await provider.generatePlan('search lunch', ['searchTransactions']);
      expect(plan.tool).toBe('searchTransactions');
      expect(plan.arguments).toEqual({ query: 'lunch' });
    });

    it('handles missing optional fields with defaults', async () => {
      provider.configure(makeConfig());
      fetchSpy.mockResolvedValue(jsonResponse({
        choices: [{ message: { content: '{"tool":"deleteExpense","arguments":{"id":1}}' } }],
      }));

      const plan = await provider.generatePlan('delete expense 1', ['deleteExpense']);
      expect(plan.intent).toBe('Unknown');
      expect(plan.confidence).toBe(0.5);
      expect(plan.tool).toBe('deleteExpense');
    });
  });
});


