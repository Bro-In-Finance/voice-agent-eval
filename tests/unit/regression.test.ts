/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */
import { describe, it, expect } from 'vitest';
import { detectRegressions } from '../../src/regression/detector.js';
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

describe('detectRegressions', () => {
  it('detects pass -> fail', () => {
    const baseline = [makeResult({ caseId: 'c1', passed: true, aggregate: 0.9 })];
    const current = [makeResult({ caseId: 'c1', passed: false, aggregate: 0.4 })];

    const regressions = detectRegressions(baseline, current);
    expect(regressions.length).toBeGreaterThan(0);
    expect(regressions[0].type).toBe('pass_to_fail');
  });

  it('detects score drop', () => {
    const baseline = [makeResult({ caseId: 'c1', passed: true, aggregate: 0.95 })];
    const current = [makeResult({ caseId: 'c1', passed: true, aggregate: 0.7 })];

    const regressions = detectRegressions(baseline, current);
    expect(regressions.some((r) => r.type === 'score_drop')).toBe(true);
  });

  it('detects category pass rate drop', () => {
    const baseline = [
      makeResult({ caseId: 'c1', category: 'guard', passed: true }),
      makeResult({ caseId: 'c2', category: 'guard', passed: true }),
    ];
    const current = [
      makeResult({ caseId: 'c1', category: 'guard', passed: false }),
      makeResult({ caseId: 'c2', category: 'guard', passed: false }),
    ];

    const regressions = detectRegressions(baseline, current);
    expect(
      regressions.some((r) => r.type === 'category_drop')
    ).toBe(true);
  });

  it('returns empty for stable results', () => {
    const baseline = [makeResult({ caseId: 'c1', passed: true, aggregate: 0.9 })];
    const current = [makeResult({ caseId: 'c1', passed: true, aggregate: 0.88 })];

    const regressions = detectRegressions(baseline, current);
    expect(regressions).toEqual([]);
  });
});
