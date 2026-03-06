/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */
import type { EvaluationConfig, RunnerOptions } from '../types.js';

export const DEFAULT_EVALUATION: EvaluationConfig = {
  judges: [
    {
      type: 'llm',
      config: { model: 'gpt-4o-mini', temperature: 0.1 },
    },
  ],
  thresholds: {
    perDimension: 0.7,
    aggregate: 0.85,
  },
  weights: {
    tool_selection: 0.35,
    relevance: 0.25,
    compliance: 0.25,
    hallucination: 0.15,
  },
};

export const DEFAULT_RUNNER_OPTIONS: RunnerOptions = {
  delay: 2000,
  timeout: 45000,
  retries: 2,
  target: 0.85,
  concurrency: 1,
  saveBaseline: false,
  showCoverage: false,
};

export const BASELINE_FILE = 'vae-baseline.json';
export const DEFAULT_REPORT_FILE = 'vae-report';
export const SESSION_REFRESH_INTERVAL = 30;
export const SCORE_DROP_THRESHOLD = 0.15;
export const CATEGORY_DROP_THRESHOLD = 0.15;
