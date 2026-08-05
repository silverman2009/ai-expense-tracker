import type { AIProviderConfig, AIModel, ExecutionPlan } from '@et/shared';

/**
 * AI Provider Interface
 *
 * Responsibility: Defines the contract for AI provider implementations.
 * All AI providers (OpenAI, Anthropic, Google, etc.) must implement this interface.
 *
 * Dependencies: Shared types (AIProviderConfig, AIModel, ExecutionPlan)
 *
 * Usage: Implemented by provider adapters in the infrastructure layer.
 * The AI Planner depends on this interface, not concrete providers.
 */
export interface IAIProvider {
  /**
   * Provider type identifier.
   */
  readonly providerType: string;

  /**
   * Configures the provider with API key, base URL, and model.
   * @param config - Provider configuration
   */
  configure(config: AIProviderConfig): void;

  /**
   * Tests the connection to the AI provider.
   * @returns True if connection is successful
   * @throws Error with message if connection fails
   */
  testConnection(): Promise<boolean>;

  /**
   * Retrieves available models from the provider.
   * @returns Array of available models
   */
  getModels(): Promise<AIModel[]>;

  /**
   * Generates an execution plan from a natural language request.
   * @param userRequest - The user's natural language input
   * @param availableTools - List of available tool names for context
   * @returns Structured execution plan
   */
  generatePlan(userRequest: string, availableTools: string[], history?: { role: 'user' | 'assistant'; content: string }[]): Promise<ExecutionPlan>;

  /**
   * Generates a human-friendly response message after tool execution.
   * @param userRequest - Original user request
   * @param plan - The execution plan
   * @param result - Tool execution result
   * @returns Natural language response
   */
  generateResponse(userRequest: string, plan: ExecutionPlan, result: unknown, history?: { role: 'user' | 'assistant'; content: string }[]): Promise<string>;
}
