/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */

// Public API
export { TestRunner } from './runner/test-runner.js';
export { loadConfig, validateConfig } from './config/loader.js';
export { evaluate } from './eval/evaluator.js';
export { judgeResponse } from './eval/judges/llm-judge.js';
export { analyzeParty } from './parity/parity-engine.js';
export { renderParityMarkdown } from './parity/matrix-renderer.js';
export {
  detectRegressions,
  loadBaseline,
  saveBaseline,
} from './regression/detector.js';
export { computeCoverage } from './coverage/tool-coverage.js';
export { generateReports } from './report/report-generator.js';
export { fetchWithRetry } from './utils/retry.js';
export { redact } from './utils/redact.js';

// Types
export type {
  EvalCase,
  EvalResult,
  EvalReport,
  EvalDimensions,
  EvalSummary,
  StubClassification,
  StubSummary,
  Regression,
  ToolResult,
  VaeConfig,
  PathConfig,
  ConnectionConfig,
  AuthConfig,
  EvaluationConfig,
  JudgeConfig,
  ParityConfig,
  ParityReport,
  ParityGap,
  ParityScorecard,
  ParityFeature,
  ParityCategory,
  ParityStatus,
  CoverageReport,
  CoveragePathReport,
  RunnerOptions,
  ReporterConfig,
  SSEEvent,
} from './types.js';
