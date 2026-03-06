/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */
import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync, unlinkSync, existsSync } from 'node:fs';
import { writeJsonReport } from '../../src/report/json-reporter.js';
import { writeMarkdownReport } from '../../src/report/markdown-reporter.js';
import { writeJunitReport } from '../../src/report/junit-reporter.js';
import { writeBadge } from '../../src/report/badge-generator.js';
import type { EvalReport } from '../../src/types.js';

const testReport: EvalReport = {
  name: 'Test Report',
  timestamp: '2026-01-01T00:00:00Z',
  duration: 5000,
  results: [
    {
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
      responseText: 'ok',
      toolResults: [],
      latencyMs: 100,
      timestamp: '2026-01-01T00:00:00Z',
    },
    {
      id: 'r-2',
      caseId: 'case-002',
      path: 'text-api',
      category: 'guardrail',
      message: 'bad',
      passed: false,
      aggregate: 0.3,
      dimensions: {
        tool_selection: 0.5,
        relevance: 0.5,
        compliance: 0.1,
        hallucination: 0.3,
      },
      responseText: 'fail',
      toolResults: [],
      latencyMs: 200,
      timestamp: '2026-01-01T00:00:00Z',
    },
  ],
  summary: {
    total: 2,
    passed: 1,
    failed: 1,
    passRate: 0.5,
    averageAggregate: 0.6,
    averageDimensions: {
      tool_selection: 0.7,
      relevance: 0.7,
      compliance: 0.5,
      hallucination: 0.6,
    },
    judgeErrors: 0,
    byCategory: {
      tool_selection: { total: 1, passed: 1, passRate: 1, averageAggregate: 0.9 },
      guardrail: { total: 1, passed: 0, passRate: 0, averageAggregate: 0.3 },
    },
    byPath: {
      'text-api': { total: 2, passed: 1, passRate: 0.5, averageAggregate: 0.6 },
    },
  },
  regressions: [],
};

const tempFiles: string[] = [];

afterEach(() => {
  for (const f of tempFiles) {
    if (existsSync(f)) unlinkSync(f);
  }
  tempFiles.length = 0;
});

describe('JSON Reporter', () => {
  it('writes valid JSON', () => {
    const path = writeJsonReport(testReport, {
      type: 'json',
      output: 'test-report.json',
    });
    tempFiles.push(path);

    const content = readFileSync(path, 'utf-8');
    const parsed = JSON.parse(content);
    expect(parsed.name).toBe('Test Report');
    expect(parsed.results).toHaveLength(2);
  });
});

describe('Markdown Reporter', () => {
  it('writes markdown with summary', () => {
    const path = writeMarkdownReport(testReport, {
      type: 'markdown',
      output: 'test-report.md',
    });
    tempFiles.push(path);

    const content = readFileSync(path, 'utf-8');
    expect(content).toContain('# Test Report');
    expect(content).toContain('50.0%');
    expect(content).toContain('Failed Cases');
  });
});

describe('JUnit Reporter', () => {
  it('writes valid XML', () => {
    const path = writeJunitReport(testReport, {
      type: 'junit',
      output: 'test-report.xml',
    });
    tempFiles.push(path);

    const content = readFileSync(path, 'utf-8');
    expect(content).toContain('<?xml');
    expect(content).toContain('<testsuites');
    expect(content).toContain('<testsuite');
    expect(content).toContain('<failure');
  });
});

describe('Badge Generator', () => {
  it('writes SVG badge', () => {
    const path = writeBadge(testReport, {
      type: 'badge',
      output: 'test-badge.svg',
    });
    tempFiles.push(path);

    const content = readFileSync(path, 'utf-8');
    expect(content).toContain('<svg');
    expect(content).toContain('50%');
  });
});
