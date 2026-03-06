/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */
import { describe, it, expect } from 'vitest';
import { computeCoverage } from '../../src/coverage/tool-coverage.js';
import type { EvalResult } from '../../src/types.js';

function makeResult(
  overrides: Partial<EvalResult>
): EvalResult {
  return {
    id: 'r-1',
    caseId: 'case-001',
    path: 'text-api',
    category: 'tool_selection',
    message: 'test',
    passed: true,
    aggregate: 0.9,
    dimensions: {
      tool_selection: 0.9,
      relevance: 0.9,
      compliance: 0.9,
      hallucination: 0.9,
    },
    responseText: 'response',
    toolResults: [],
    latencyMs: 100,
    timestamp: new Date().toISOString(),
    ...overrides,
  };
}

describe('Tool Coverage', () => {
  it('computes coverage against catalog', () => {
    const results: EvalResult[] = [
      makeResult({
        path: 'text-api',
        expectedTool: 'get_weather',
        actualTool: 'get_weather',
      }),
      makeResult({
        path: 'text-api',
        expectedTool: 'search',
        actualTool: 'search',
      }),
    ];

    const catalog = {
      'text-api': [
        'get_weather',
        'search',
        'navigate',
        'list_users',
      ],
    };

    const report = computeCoverage(results, catalog);
    expect(report.paths).toHaveLength(1);

    const path = report.paths[0];
    expect(path.pathId).toBe('text-api');
    expect(path.testedTools).toContain('get_weather');
    expect(path.testedTools).toContain('search');
    expect(path.untestedTools).toContain('navigate');
    expect(path.untestedTools).toContain('list_users');
    expect(path.coveragePercent).toBe(50);
  });

  it('returns 100% when no catalog provided', () => {
    const results: EvalResult[] = [
      makeResult({
        path: 'text-api',
        expectedTool: 'get_weather',
      }),
    ];

    const report = computeCoverage(results, {});
    expect(report.paths[0].coveragePercent).toBe(100);
  });
});
