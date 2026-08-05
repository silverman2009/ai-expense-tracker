import type { Database } from 'sqlite3';
import { AIProviderConfig } from '@et/shared';
import { IAIConfigRepository } from '../../domain/repositories/ai-config.repository.js';
import { queryGet, queryRun, queryAll } from '../database/sqlite-helpers.js';

interface AISettingsRow {
  id?: number;
  provider: string;
  api_key: string;
  base_url: string | null;
  model: string;
  temperature: string;
  is_active: number;
  created_at?: string;
  updated_at?: string;
}

export class SqliteAIConfigRepository implements IAIConfigRepository {
  constructor(private readonly db: Database) {}

  async getActiveConfig(): Promise<AIProviderConfig | null> {
    const row = await queryGet<AISettingsRow>(
      this.db,
      `SELECT id, provider, api_key, base_url, model, temperature, is_active, created_at, updated_at
       FROM ai_provider_settings WHERE is_active = 1 ORDER BY id DESC LIMIT 1`
    );
    if (!row) return null;
    return this.mapRow(row);
  }

  async saveConfig(config: AIProviderConfig): Promise<AIProviderConfig> {
    const now = new Date().toISOString();

    // Find existing active record by provider
    const existing = await queryGet<AISettingsRow>(
      this.db,
      `SELECT * FROM ai_provider_settings WHERE provider = ? AND is_active = 1`,
      [config.provider]
    );

    if (existing) {
      // Update existing record
      await queryRun(this.db, `
        UPDATE ai_provider_settings
        SET api_key = ?, base_url = ?, model = ?, temperature = ?, updated_at = ?
        WHERE id = ?
      `, [
        config.apiKey,
        config.baseUrl ?? null,
        config.model,
        (config as any).temperature ?? '0.7',
        now,
        existing.id
      ]);

      return {
        ...config,
        id: existing.id,
        isActive: true,
        createdAt: existing.created_at,
        updatedAt: now
      };
    } else {
      // Insert new record
      const result = await queryRun(this.db, `
        INSERT INTO ai_provider_settings
        (provider, api_key, base_url, model, temperature, is_active, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, 1, ?, ?)
      `, [
        config.provider,
        config.apiKey,
        config.baseUrl ?? null,
        config.model,
        (config as any).temperature ?? '0.7',
        now,
        now
      ]);

      return {
        ...config,
        id: result.lastID,
        isActive: true,
        createdAt: now,
        updatedAt: now
      };
    }
  }

  private mapRow(row: AISettingsRow): AIProviderConfig {
    return {
      id: row.id,
      provider: row.provider as AIProviderConfig['provider'],
      apiKey: row.api_key,
      baseUrl: row.base_url ?? undefined,
      model: row.model,
      temperature: row.temperature ?? undefined,
      isActive: !!row.is_active,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}
