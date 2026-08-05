import { AIProviderFactory } from '../infrastructure/ai/ai-provider.factory.js';
import { OpenAICompatibleProvider } from '../infrastructure/ai/openai-compatible.provider.js';
import { jest } from '@jest/globals';

describe('AIProviderFactory', () => {
  const originalTypes = AIProviderFactory.getSupportedTypes();

  afterEach(() => {
    const currentKeys = AIProviderFactory.getSupportedTypes();
    for (const key of currentKeys) {
      if (!originalTypes.includes(key as any)) {
        AIProviderFactory.providers.delete(key as any);
      }
    }
  });

  describe('providers map', () => {
    it('contains 6 built-in provider types', () => {
      expect(AIProviderFactory.providers.size).toBe(6);
    });

    it('includes openai', () => {
      expect(AIProviderFactory.providers.has('openai')).toBe(true);
    });

    it('includes openai-compatible', () => {
      expect(AIProviderFactory.providers.has('openai-compatible')).toBe(true);
    });

    it('includes openrouter', () => {
      expect(AIProviderFactory.providers.has('openrouter')).toBe(true);
    });

    it('includes anthropic', () => {
      expect(AIProviderFactory.providers.has('anthropic')).toBe(true);
    });

    it('includes google', () => {
      expect(AIProviderFactory.providers.has('google')).toBe(true);
    });

    it('includes mistral', () => {
      expect(AIProviderFactory.providers.has('mistral')).toBe(true);
    });
  });

  describe('getSupportedTypes()', () => {
    it('returns an array', () => {
      const types = AIProviderFactory.getSupportedTypes();
      expect(Array.isArray(types)).toBe(true);
    });

    it('returns all 6 built-in types', () => {
      const types = AIProviderFactory.getSupportedTypes();
      expect(types).toHaveLength(6);
      expect(types).toContain('openai');
      expect(types).toContain('openai-compatible');
      expect(types).toContain('openrouter');
      expect(types).toContain('anthropic');
      expect(types).toContain('google');
      expect(types).toContain('mistral');
    });

    it('reflects newly registered types', () => {
      AIProviderFactory.register('custom-llm' as any, () => ({}) as any);
      const types = AIProviderFactory.getSupportedTypes();
      expect(types).toContain('custom-llm');
    });
  });

  describe('create()', () => {
    it('creates an OpenAICompatibleProvider for openai type', () => {
      const provider = AIProviderFactory.create('openai');
      expect(provider).toBeDefined();
      expect(provider).toBeInstanceOf(OpenAICompatibleProvider);
      expect(provider.providerType).toBe('openai-compatible');
    });

    it('creates an OpenAICompatibleProvider for openai-compatible type', () => {
      const provider = AIProviderFactory.create('openai-compatible');
      expect(provider).toBeDefined();
      expect(provider).toBeInstanceOf(OpenAICompatibleProvider);
    });

    it('creates an OpenAICompatibleProvider for openrouter type', () => {
      const provider = AIProviderFactory.create('openrouter');
      expect(provider).toBeDefined();
      expect(provider).toBeInstanceOf(OpenAICompatibleProvider);
    });

    it('creates an OpenAICompatibleProvider for anthropic type', () => {
      const provider = AIProviderFactory.create('anthropic');
      expect(provider).toBeDefined();
      expect(provider).toBeInstanceOf(OpenAICompatibleProvider);
    });

    it('creates an OpenAICompatibleProvider for google type', () => {
      const provider = AIProviderFactory.create('google');
      expect(provider).toBeDefined();
      expect(provider).toBeInstanceOf(OpenAICompatibleProvider);
    });

    it('creates an OpenAICompatibleProvider for mistral type', () => {
      const provider = AIProviderFactory.create('mistral');
      expect(provider).toBeDefined();
      expect(provider).toBeInstanceOf(OpenAICompatibleProvider);
    });

    it('throws for unsupported provider type', () => {
      expect(() => AIProviderFactory.create('unsupported' as any)).toThrow(
        'Provider type "unsupported" is not supported',
      );
    });

    it('throws for empty string provider type', () => {
      expect(() => AIProviderFactory.create('' as any)).toThrow(
        'Provider type "" is not supported',
      );
    });

    it('returns a new instance on each call', () => {
      const a = AIProviderFactory.create('openai');
      const b = AIProviderFactory.create('openai');
      expect(a).not.toBe(b);
    });

    it('returned provider has all IAIProvider methods', () => {
      const provider = AIProviderFactory.create('openai');
      expect(typeof provider.configure).toBe('function');
      expect(typeof provider.testConnection).toBe('function');
      expect(typeof provider.getModels).toBe('function');
      expect(typeof provider.generatePlan).toBe('function');
      expect(typeof provider.generateResponse).toBe('function');
    });
  });

  describe('register()', () => {
    it('adds a new provider type', () => {
      const mockFactory = jest.fn(() => ({
        providerType: 'custom',
        configure: jest.fn(),
        testConnection: jest.fn(),
        getModels: jest.fn(),
        generatePlan: jest.fn(),
        generateResponse: jest.fn(),
      })) as any;

      AIProviderFactory.register('custom' as any, mockFactory);
      expect(AIProviderFactory.providers.get('custom' as any)).toBeDefined();
    });

    it('create() uses registered factory for new type', () => {
      const mockInstance = {
        providerType: 'custom',
        configure: jest.fn(),
        testConnection: jest.fn(),
        getModels: jest.fn(),
        generatePlan: jest.fn(),
        generateResponse: jest.fn(),
      };
      const mockFactory = jest.fn(() => mockInstance) as any;

      AIProviderFactory.register('custom' as any, mockFactory);
      const provider = AIProviderFactory.create('custom' as any);
      expect(mockFactory).toHaveBeenCalledTimes(1);
      expect(provider).toBe(mockInstance);
    });

    it('overwrites an existing provider type', () => {
      const firstFactory = jest.fn(() => ({ providerType: 'first' })) as any;
      const secondFactory = jest.fn(() => ({ providerType: 'second' })) as any;

      AIProviderFactory.register('overwrite-me' as any, firstFactory);
      AIProviderFactory.register('overwrite-me' as any, secondFactory);

      const provider = AIProviderFactory.create('overwrite-me' as any);
      expect(firstFactory).not.toHaveBeenCalled();
      expect(secondFactory).toHaveBeenCalledTimes(1);
      expect(provider.providerType).toBe('second');
    });

    it('does not affect other types when registering a new one', () => {
      const originalSize = AIProviderFactory.providers.size;
      AIProviderFactory.register('brand-new' as any, (() => ({})) as any);
      expect(AIProviderFactory.providers.size).toBe(originalSize + 1);
      const provider = AIProviderFactory.create('openai');
      expect(provider).toBeDefined();
    });
  });
});
