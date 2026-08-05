import type { AIProviderConfig } from '@et/shared';

/**
 * Interface for persisting AI provider configuration.
 */
export interface IAIConfigRepository {
  /**
   * Retrieves the active AI provider configuration.
   * Returns null if no active config is stored.
   */
  getActiveConfig(): Promise<AIProviderConfig | null>;

  /**
   * Saves (upserts) the AI provider configuration.
   * Deactivates any previous config and stores the new one.
   */
  saveConfig(config: AIProviderConfig): Promise<AIProviderConfig>;
}
