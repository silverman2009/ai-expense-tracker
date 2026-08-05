import {IAIProvider} from '../../infrastructure/ai/ai-provider.interface.js';
import {AIProviderFactory} from '../../infrastructure/ai/ai-provider.factory.js';
import {ToolRegistry} from './tool-registry.service.js';
import {IAIConfigRepository} from '../../domain/repositories/ai-config.repository.js';
import type {AIAssistantResponse, AIProviderConfig, ExecutionPlan} from '@et/shared';

/**
 * AI Service
 *
 * Responsibility: Orchestrates the AI planning and execution pipeline.
 * 1. Receives user natural language request
 * 2. Generates execution plan via AI provider
 * 3. Executes the planned tool via ToolRegistry
 * 4. Generates human-friendly response
 *
 * Dependencies: IAIProvider (configurable), ToolRegistry, IAIConfigRepository
 *
 * Usage: Used by AIController to handle chat requests.
 */
export class AIService {
    private provider: IAIProvider | null = null;

    constructor(
        private readonly toolRegistry: ToolRegistry,
        private readonly configRepository: IAIConfigRepository,
        providerConfig: AIProviderConfig | null = null
    ) {
        if (providerConfig) {
            this.configureProvider(providerConfig);
        }
    }

    configureProvider(config: AIProviderConfig): void {
        this.provider = AIProviderFactory.create(config.provider);
        this.provider.configure(config);
    }

    async loadConfig(): Promise<void> {
        const config = await this.configRepository.getActiveConfig();
        if (config) {
            this.configureProvider(config);
        }
    }

    isConfigured(): boolean {
        return this.provider !== null;
    }

    async testConnection(config: AIProviderConfig): Promise<boolean> {
        const testProvider = AIProviderFactory.create(config.provider);
        testProvider.configure(config);
        return testProvider.testConnection();
    }

    async getModels(config: AIProviderConfig): Promise<{ id: string; name: string; provider: string }[]> {
        const modelProvider = AIProviderFactory.create(config.provider);
        modelProvider.configure(config);
        return modelProvider.getModels();
    }

    async saveConfig(config: AIProviderConfig): Promise<AIProviderConfig> {
        const saved = await this.configRepository.saveConfig(config);
        this.configureProvider(saved);
        return saved;
    }

    getProviderConfig(): Promise<AIProviderConfig | null> {
        return this.configRepository.getActiveConfig();
    }

    async processRequest(userRequest: string, history: { role: 'user' | 'assistant'; content: string }[] = []): Promise<AIAssistantResponse> {
        if (!this.provider) {
            throw new Error('تنظیمات هوش مصنوعی انجام نشده است');
        }

        const availableTools = this.toolRegistry.getAvailableTools();

        // Step 1: Generate plan (with history context)
        const plan: ExecutionPlan = await this.provider.generatePlan(userRequest, availableTools, history);

        // Step 2: Execute tool
        const executionResult = await this.toolRegistry.executeTool(plan.tool, plan.arguments);

        // Step 3: Generate response (with history context)
        const responseMessage = await this.provider.generateResponse(userRequest, plan, executionResult.data, history);

        return {
            userMessage: userRequest,
            plan,
            executedTool: plan.tool,
            executionResult,
            responseMessage,
        };
    }
}
