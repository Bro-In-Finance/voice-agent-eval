/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { validateConfig } from '../../src/config/loader.js';
import { vaeConfigSchema } from '../../src/config/schema.js';

describe('Config Schema', () => {
  it('validates a minimal valid config', () => {
    const config = {
      version: '1',
      name: 'Test',
      paths: [
        {
          id: 'text-api',
          type: 'text',
          connection: {
            endpoint: 'https://api.example.com/chat',
          },
        },
      ],
      evaluation: {
        judges: [{ type: 'llm', config: { model: 'gpt-4o-mini' } }],
        thresholds: { perDimension: 0.7, aggregate: 0.85 },
        weights: {
          tool_selection: 0.35,
          relevance: 0.25,
          compliance: 0.25,
          hallucination: 0.15,
        },
      },
    };

    expect(() => vaeConfigSchema.parse(config)).not.toThrow();
  });

  it('rejects missing required fields', () => {
    const config = {
      version: '1',
      // missing name, paths, evaluation
    };

    expect(() => vaeConfigSchema.parse(config)).toThrow();
  });

  it('rejects invalid path type', () => {
    const config = {
      version: '1',
      name: 'Test',
      paths: [
        {
          id: 'x',
          type: 'websocket', // invalid
          connection: {},
        },
      ],
      evaluation: {
        judges: [{ type: 'llm', config: {} }],
        thresholds: { perDimension: 0.7, aggregate: 0.85 },
        weights: {
          tool_selection: 0.35,
          relevance: 0.25,
          compliance: 0.25,
          hallucination: 0.15,
        },
      },
    };

    expect(() => vaeConfigSchema.parse(config)).toThrow();
  });

  it('validates tool aliases', () => {
    const config = {
      version: '1',
      name: 'Test',
      paths: [
        { id: 'a', type: 'text', connection: {} },
      ],
      evaluation: {
        judges: [{ type: 'llm', config: {} }],
        thresholds: { perDimension: 0.7, aggregate: 0.85 },
        weights: {
          tool_selection: 0.35,
          relevance: 0.25,
          compliance: 0.25,
          hallucination: 0.15,
        },
      },
      toolAliases: {
        get_weather: ['fetch_weather', 'weather_lookup'],
      },
    };

    expect(() => vaeConfigSchema.parse(config)).not.toThrow();
  });

  it('validates role auth config', () => {
    const config = {
      version: '1',
      name: 'Test',
      paths: [
        { id: 'a', type: 'text', connection: {} },
      ],
      evaluation: {
        judges: [{ type: 'llm', config: {} }],
        thresholds: { perDimension: 0.7, aggregate: 0.85 },
        weights: {
          tool_selection: 0.35,
          relevance: 0.25,
          compliance: 0.25,
          hallucination: 0.15,
        },
      },
      auth: {
        roles: {
          admin: {
            endpoint: '/auth/login',
            email: 'admin@test.com',
            password: 'pass',
          },
        },
      },
    };

    expect(() => vaeConfigSchema.parse(config)).not.toThrow();
  });
});

describe('validateConfig', () => {
  it('returns valid for fixture config', () => {
    const result = validateConfig(
      'fixtures/configs/basic-text.yaml'
    );
    expect(result.valid).toBe(true);
  });

  it('returns invalid for non-existent file', () => {
    const result = validateConfig('nonexistent.yaml');
    expect(result.valid).toBe(false);
    expect(result.errors).toBeDefined();
  });
});
