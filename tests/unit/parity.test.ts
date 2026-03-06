/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */
import { describe, it, expect } from 'vitest';
import { analyzeParty } from '../../src/parity/parity-engine.js';
import { renderParityMarkdown } from '../../src/parity/matrix-renderer.js';
import type { EvalResult, ParityConfig } from '../../src/types.js';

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

describe('Parity Engine', () => {
  const config: ParityConfig = {
    paths: ['text-api', 'voice-rtc'],
    categories: [
      {
        name: 'Tool Selection',
        features: [
          { name: 'Weather', testRef: 'weather-001' },
          { name: 'Search', testRef: 'search-001' },
        ],
      },
    ],
  };

  it('detects full parity when all features pass on all paths', () => {
    const results: EvalResult[] = [
      makeResult({ caseId: 'weather-001', path: 'text-api', passed: true }),
      makeResult({ caseId: 'weather-001', path: 'voice-rtc', passed: true }),
      makeResult({ caseId: 'search-001', path: 'text-api', passed: true }),
      makeResult({ caseId: 'search-001', path: 'voice-rtc', passed: true }),
    ];

    const report = analyzeParty(results, config);
    expect(report.gaps).toEqual([]);
    expect(report.scorecards[0].percentage).toBe(100);
    expect(report.scorecards[1].percentage).toBe(100);
  });

  it('detects gaps when a feature fails on one path', () => {
    const results: EvalResult[] = [
      makeResult({ caseId: 'weather-001', path: 'text-api', passed: true }),
      makeResult({ caseId: 'weather-001', path: 'voice-rtc', passed: false }),
      makeResult({ caseId: 'search-001', path: 'text-api', passed: true }),
      makeResult({ caseId: 'search-001', path: 'voice-rtc', passed: true }),
    ];

    const report = analyzeParty(results, config);
    expect(report.gaps.length).toBe(1);
    expect(report.gaps[0].pathId).toBe('voice-rtc');
    expect(report.gaps[0].feature).toBe('Weather');
  });

  it('renders markdown with tables', () => {
    const results: EvalResult[] = [
      makeResult({ caseId: 'weather-001', path: 'text-api', passed: true }),
      makeResult({ caseId: 'weather-001', path: 'voice-rtc', passed: false }),
    ];

    const report = analyzeParty(results, config);
    const md = renderParityMarkdown(report);

    expect(md).toContain('# Cross-Path Parity Matrix');
    expect(md).toContain('## Tool Selection');
    expect(md).toContain('| Weather');
    expect(md).toContain('Y');
    expect(md).toContain('N');
  });
});
