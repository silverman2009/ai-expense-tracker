import type { AIProviderType } from '@et/shared';
import { IAIProvider } from './ai-provider.interface.js';
import { OpenAICompatibleProvider } from './openai-compatible.provider.js';

/**
 * AI Provider Factory
 *
 * Responsibility: Creates the appropriate AI provider instance based on type.
 * Centralizes provider instantiation for easy extension.
 *
 * Dependencies: IAIProvider implementations
 *
 * Usage: Called by AIService when configuring the active provider.
 * To add a new provider, register it in the providers map.
 */
const providers: Map<AIProviderType, () => IAIProvider> = new Map([
  ['openai', () => new OpenAICompatibleProvider()],
  ['openai-compatible', () => new OpenAICompatibleProvider()],
  ['openrouter', () => new OpenAICompatibleProvider()],
  ['anthropic', () => new OpenAICompatibleProvider()],
  ['google', () => new OpenAICompatibleProvider()],
  ['mistral', () => new OpenAICompatibleProvider()],
]);

export const AIProviderFactory = {
  providers,

  create(type: AIProviderType): IAIProvider {
    const factory = providers.get(type);
    if (!factory) {
      throw new Error(`Provider type "${type}" is not supported`);
    }
    return factory();
  },

  register(type: AIProviderType, factory: () => IAIProvider): void {
    providers.set(type, factory);
  },

  getSupportedTypes(): AIProviderType[] {
    return Array.from(providers.keys());
  },
};
