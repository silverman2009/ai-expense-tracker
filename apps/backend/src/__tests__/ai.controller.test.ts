import { jest } from '@jest/globals';
import { AIController } from '../presentation/controllers/ai.controller.js';
import type { AIService } from '../application/services/ai.service.js';
import type { AIProviderConfig, AIAssistantResponse } from '@et/shared';

function mockReq(overrides: Record<string, unknown> = {}) {
  return { body: {}, params: {}, query: {}, ...overrides } as unknown as import('express').Request;
}

function mockRes() {
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };
  return res as unknown as import('express').Response & { status: jest.Mock; json: jest.Mock };
}

function createMockService(): jest.Mocked<AIService> {
  return {
    isConfigured: jest.fn(),
    configureProvider: jest.fn(),
    loadConfig: jest.fn(),
    testConnection: jest.fn(),
    getModels: jest.fn(),
    saveConfig: jest.fn(),
    getProviderConfig: jest.fn(),
    processRequest: jest.fn(),
  } as unknown as jest.Mocked<AIService>;
}

const fullResponse: AIAssistantResponse = {
  userMessage: 'سلام',
  plan: { intent: 'x', tool: 'createExpense', arguments: {}, confidence: 1 },
  executedTool: 'createExpense',
  executionResult: { success: true, data: { id: 1 } },
  responseMessage: 'ثبت شد',
};

describe('AIController', () => {
  let service: jest.Mocked<AIService>;
  let controller: AIController;

  beforeEach(() => {
    service = createMockService();
    controller = new AIController(service);
  });

  describe('chat()', () => {
    it('returns 400 when the message field is missing', async () => {
      const res = mockRes();
      await controller.chat(mockReq({ body: {} }), res);
      expect(res.status).toHaveBeenCalledWith(400);
    });

    it('returns the AI response for a valid message', async () => {
      service.processRequest.mockResolvedValue(fullResponse);
      const res = mockRes();
      await controller.chat(mockReq({ body: { message: 'سلام' } }), res);
      expect(res.json).toHaveBeenCalledWith({ success: true, data: fullResponse });
    });

    it('returns 500 when the service throws', async () => {
      service.processRequest.mockRejectedValue(new Error('تنظیمات انجام نشده'));
      const res = mockRes();
      await controller.chat(mockReq({ body: { message: 'x' } }), res);
      expect(res.status).toHaveBeenCalledWith(500);
    });
  });

  describe('testConnection()', () => {
    it('returns the connection result', async () => {
      service.testConnection.mockResolvedValue(true);
      const config: AIProviderConfig = {
        provider: 'openai-compatible',
        apiKey: 'sk-test',
        model: 'gpt-4o',
        isActive: true,
      };
      const res = mockRes();
      await controller.testConnection(mockReq({ body: config }), res);
      expect(res.json).toHaveBeenCalledWith({ success: true, data: { connected: true } });
    });

    it('returns 400 when the service throws', async () => {
      service.testConnection.mockRejectedValue(new Error('خطا'));
      const res = mockRes();
      await controller.testConnection(mockReq({ body: {} }), res);
      expect(res.status).toHaveBeenCalledWith(400);
    });
  });

  describe('getModels()', () => {
    it('returns the model list', async () => {
      const models = [{ id: 'gpt-4o', name: 'gpt-4o', provider: 'openai-compatible' }];
      service.getModels.mockResolvedValue(models);
      const res = mockRes();
      await controller.getModels(mockReq({ body: { provider: 'openai', apiKey: 'sk', model: 'gpt-4o' } }), res);
      expect(res.json).toHaveBeenCalledWith({ success: true, data: models });
    });

    it('returns 400 on error', async () => {
      service.getModels.mockRejectedValue(new Error('خطا'));
      const res = mockRes();
      await controller.getModels(mockReq({ body: {} }), res);
      expect(res.status).toHaveBeenCalledWith(400);
    });
  });

  describe('getConfig()', () => {
    it('returns null when no config is saved', async () => {
      service.getProviderConfig.mockResolvedValue(null);
      const res = mockRes();
      await controller.getConfig(mockReq(), res);
      expect(res.json).toHaveBeenCalledWith({ success: true, data: null });
    });

    it('masks the API key (shows last 4 characters)', async () => {
      service.getProviderConfig.mockResolvedValue({
        provider: 'openai-compatible',
        apiKey: 'sk-abcdef1234',
        model: 'gpt-4o',
        isActive: true,
      });
      const res = mockRes();
      await controller.getConfig(mockReq(), res);

      const { data } = res.json.mock.calls[0][0] as { data: AIProviderConfig };
      expect(data.apiKey).toBe('••••••••1234');
    });
  });

  describe('saveConfig()', () => {
    it('returns 400 when required fields are missing', async () => {
      const res = mockRes();
      await controller.saveConfig(mockReq({ body: { provider: 'openai' } }), res);
      expect(res.status).toHaveBeenCalledWith(400);
    });

    it('saves the config and returns the masked version', async () => {
      const saved: AIProviderConfig = {
        id: 1,
        provider: 'openai-compatible',
        apiKey: 'sk-my-secret-key-xyz',
        model: 'gpt-4o',
        isActive: true,
      };
      service.saveConfig.mockResolvedValue(saved);

      const res = mockRes();
      await controller.saveConfig(
        mockReq({
          body: { provider: 'openai-compatible', apiKey: 'sk-my-secret-key-xyz', model: 'gpt-4o' },
        }),
        res
      );

      const { data } = res.json.mock.calls[0][0] as { data: AIProviderConfig };
      expect(data.apiKey).toBe('••••••••-xyz');
      expect(data.model).toBe('gpt-4o');
    });

    it('returns 500 when saving fails', async () => {
      service.saveConfig.mockRejectedValue(new Error('db error'));
      const res = mockRes();
      await controller.saveConfig(
        mockReq({
          body: { provider: 'openai', apiKey: 'sk-x', model: 'gpt-4o' },
        }),
        res
      );
      expect(res.status).toHaveBeenCalledWith(500);
    });
  });
});
