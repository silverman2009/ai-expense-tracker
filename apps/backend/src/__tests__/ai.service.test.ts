import { jest } from '@jest/globals';

// ESM requires unstable_mockModule — jest.mock() auto-mock does not intercept
// const-object exports. The factory function runs before any import and returns
// jest.fn() stubs for every method.
jest.unstable_mockModule('../infrastructure/ai/ai-provider.factory.js', () => ({
  AIProviderFactory: {
    create: jest.fn(),
    register: jest.fn(),
    getSupportedTypes: jest.fn(),
  },
}));

import { AIProviderFactory } from '../infrastructure/ai/ai-provider.factory.js';
import { AIService } from '../application/services/ai.service.js';
import type { ToolRegistry } from '../application/services/tool-registry.service.js';
import type { IAIConfigRepository } from '../domain/repositories/ai-config.repository.js';
import type { AIProviderConfig, ExecutionPlan, ToolExecutionResult } from '@et/shared';
import type { IAIProvider } from '../infrastructure/ai/ai-provider.interface.js';

const mockedFactory = AIProviderFactory as unknown as {
  create: jest.Mock;
  register: jest.Mock;
  getSupportedTypes: jest.Mock;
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
    mockedFactory.create = jest.fn().mockReturnValue(provider);
  });

  describe('isConfigured()', () => {
    it('is false by default with no provider config', () => {
      const service = new AIService(toolRegistry, configRepo, null);
      expect(service.isConfigured()).toBe(false);
    });

    it('is true when constructed with a provider config', () => {
      const service = new AIService(toolRegistry, configRepo, makeConfig());
      expect(service.isConfigured()).toBe(true);
      expect(mockedFactory.create).toHaveBeenCalledWith('openai-compatible');
      expect(provider.configure).toHaveBeenCalled();
    });
  });

  describe('configureProvider()', () => {
    it('creates and configures a provider from the given config', () => {
      const service = new AIService(toolRegistry, configRepo, null);
      service.configureProvider(makeConfig({ provider: 'mistral' }));
      expect(mockedFactory.create).toHaveBeenCalledWith('mistral');
      expect(service.isConfigured()).toBe(true);
    });
  });

  describe('loadConfig()', () => {
    it('configures the provider when an active config exists', async () => {
      configRepo.getActiveConfig.mockResolvedValue(makeConfig());
      const service = new AIService(toolRegistry, configRepo, null);
      await service.loadConfig();
      expect(service.isConfigured()).toBe(true);
      expect(configRepo.getActiveConfig).toHaveBeenCalled();
    });

    it('leaves the service unconfigured when there is no active config', async () => {
      configRepo.getActiveConfig.mockResolvedValue(null);
      const service = new AIService(toolRegistry, configRepo, null);
      await service.loadConfig();
      expect(service.isConfigured()).toBe(false);
    });
  });

  describe('testConnection()', () => {
    it('builds a throwaway provider and tests it', async () => {
      const otherProvider = createMockProvider();
      otherProvider.testConnection.mockResolvedValue(true);
      mockedFactory.create.mockReturnValue(otherProvider);
      const service = new AIService(toolRegistry, configRepo, null);
      const result = await service.testConnection(makeConfig());
      expect(result).toBe(true);
      expect(otherProvider.testConnection).toHaveBeenCalled();
    });
  });

  describe('getModels()', () => {
    it('builds a throwaway provider and returns its models', async () => {
      const otherProvider = createMockProvider();
      otherProvider.getModels.mockResolvedValue([
        { id: 'gpt-4o', name: 'gpt-4o', provider: 'openai-compatible' },
      ]);
      mockedFactory.create.mockReturnValue(otherProvider);
      const service = new AIService(toolRegistry, configRepo, null);
      const models = await service.getModels(makeConfig());
      expect(models).toEqual([{ id: 'gpt-4o', name: 'gpt-4o', provider: 'openai-compatible' }]);
    });
  });

  describe('saveConfig()', () => {
    it('persists the config, configures the provider, and returns the saved config', async () => {
      const input = makeConfig({ apiKey: 'sk-new' });
      const saved = makeConfig({ apiKey: 'sk-new' });
      configRepo.saveConfig.mockResolvedValue(saved);
      const service = new AIService(toolRegistry, configRepo, null);
      const result = await service.saveConfig(input);
      expect(configRepo.saveConfig).toHaveBeenCalledWith(input);
      expect(service.isConfigured()).toBe(true);
      expect(result).toBe(saved);
    });
  });

  describe('getProviderConfig()', () => {
    it('delegates to the config repository', async () => {
      configRepo.getActiveConfig.mockResolvedValue(makeConfig());
      const service = new AIService(toolRegistry, configRepo, null);
      const result = await service.getProviderConfig();
      expect(result).toEqual(makeConfig());
    });
  });

  describe('processRequest()', () => {
    it('throws when no provider is configured', async () => {
      const service = new AIService(toolRegistry, configRepo, null);
      await expect(service.processRequest('سلام')).rejects.toThrow(
        'تنظیمات هوش مصنوعی انجام نشده است'
      );
    });

    it('runs the full plan -> execute -> respond pipeline', async () => {
      const plan: ExecutionPlan = {
        intent: 'record_expense',
        tool: 'createExpense',
        arguments: { amount: 1000 },
        confidence: 0.9,
      };
      provider.generatePlan.mockResolvedValue(plan);
      const executionResult: ToolExecutionResult = { success: true, data: { id: 1 } };
      toolRegistry.executeTool.mockResolvedValue(executionResult);
      provider.generateResponse.mockResolvedValue('هزینه ثبت شد');

      const service = new AIService(toolRegistry, configRepo, makeConfig());
      const response = await service.processRequest('یه هزینه ثبت کن');

      expect(provider.generatePlan).toHaveBeenCalledWith('یه هزینه ثبت کن', ['createExpense']);
      expect(toolRegistry.executeTool).toHaveBeenCalledWith('createExpense', { amount: 1000 });
      expect(provider.generateResponse).toHaveBeenCalledWith(
        'یه هزینه ثبت کن',
        plan,
        { id: 1 }
      );
      expect(response).toEqual({
        userMessage: 'یه هزینه ثبت کن',
        plan,
        executedTool: 'createExpense',
        executionResult,
        responseMessage: 'هزینه ثبت شد',
      });
    });

    it('handles errors thrown by provider.generatePlan()', async () => {
      const service = new AIService(toolRegistry, configRepo, makeConfig());
      provider.generatePlan.mockImplementation(() => {
        throw new Error('Plan generation error');
      });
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
      toolRegistry.executeTool.mockImplementation(() => {
        throw new Error('Tool execution error');
      });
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
      provider.generateResponse.mockImplementation(() => {
        throw new Error('Response generation error');
      });
      const service = new AIService(toolRegistry, configRepo, makeConfig());
      await expect(service.processRequest('test')).rejects.toThrow('Response generation error');
    });
  });
});
