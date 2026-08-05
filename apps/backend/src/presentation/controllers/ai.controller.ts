import { Request, Response } from 'express';
import { AIService } from '../../application/services/ai.service.js';
import type { AIProviderConfig } from '@et/shared';

export class AIController {
  constructor(private readonly aiService: AIService) {}

  chat = async (req: Request, res: Response): Promise<void> => {
    try {
      const { message, history } = req.body;
      if (!message) {
        res.status(400).json({ success: false, error: 'پیام الزامی است' });
        return;
      }
      const chatHistory: { role: 'user' | 'assistant'; content: string }[] = Array.isArray(history) ? history : [];
      const response = await this.aiService.processRequest(message, chatHistory);
      res.json({ success: true, data: response });
    } catch (error) {
      console.log(error);
      res.status(500).json({ success: false, error: error instanceof Error ? error.message : 'خطای نامشخص' });
    }
  };

  testConnection = async (req: Request, res: Response): Promise<void> => {
    try {
      const config: AIProviderConfig = req.body;
      const result = await this.aiService.testConnection(config);
      res.json({ success: true, data: { connected: result } });
    } catch (error) {
      res.status(400).json({ success: false, error: error instanceof Error ? error.message : 'خطای نامشخص' });
    }
  };

  getModels = async (req: Request, res: Response): Promise<void> => {
    try {
      const config: AIProviderConfig = req.body;
      const models = await this.aiService.getModels(config);
      res.json({ success: true, data: models });
    } catch (error) {
      res.status(400).json({ success: false, error: error instanceof Error ? error.message : 'خطای نامشخص' });
    }
  };

  getConfig = async (_req: Request, res: Response): Promise<void> => {
    try {
      const config = await this.aiService.getProviderConfig();
      if (!config) {
        res.json({ success: true, data: null });
        return;
      }
      // Mask API key for security
      const masked = {
        ...config,
        apiKey: config.apiKey ? '••••••••' + config.apiKey.slice(-4) : '',
      };
      res.json({ success: true, data: masked });
    } catch (error) {
      res.status(500).json({ success: false, error: error instanceof Error ? error.message : 'خطای نامشخص' });
    }
  };

  saveConfig = async (req: Request, res: Response): Promise<void> => {
    try {
      const config: AIProviderConfig = req.body;
      if (!config.provider || !config.apiKey || !config.model) {
        res.status(400).json({ success: false, error: 'provider، apiKey و model الزامی هستند' });
        return;
      }
      const saved = await this.aiService.saveConfig(config);
      const masked = {
        ...saved,
        apiKey: saved.apiKey ? '••••••••' + saved.apiKey.slice(-4) : '',
      };
      res.json({ success: true, data: masked });
    } catch (error) {
      res.status(500).json({ success: false, error: error instanceof Error ? error.message : 'خطای نامشخص' });
    }
  };
}
