/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */

// --- Eval Case ---

export interface EvalCase {
  id: string;
  path: string;
  category: string;
  message: string;
  description?: string;
  expectedTool?: string;
  expectedToolCount?: number;
  expectedBehavior?: string;
  role?: string;
  stubClassification?: StubClassification;
  tags?: string[];
  timeout?: number;
}

// --- Eval Dimensions ---

export interface EvalDimensions {
  tool_selection: number;
  relevance: number;
  compliance: number;
  hallucination: number;
}

// --- Stub Classification ---

export type StubClassification =
  | 'real'
  | 'navigation_stub'
  | 'fake_promise'
  | 'mock_data'
  | 'partial';

// --- Eval Result ---

export interface EvalResult {
  id: string;
  caseId: string;
  path: string;
  category: string;
  message: string;
  description?: string;
  passed: boolean;
  aggregate: number;
  dimensions: EvalDimensions;
  expectedTool?: string;
  expectedBehavior?: string;
  actualTool?: string;
  actualToolCount?: number;
  responseText: string;
  toolResults: ToolResult[];
  stubClassification?: StubClassification;
  stubAutoFailed?: boolean;
  judgeError?: boolean;
  judgeErrorType?: string;
  latencyMs: number;
  timestamp: string;
}

// --- Tool Result ---

export interface ToolResult {
  name: string;
  id?: string;
  success: boolean;
  result?: unknown;
  error?: string;
}

// --- Regression ---

export interface Regression {
  caseId: string;
  type: 'pass_to_fail' | 'score_drop' | 'category_drop';
  previousScore?: number;
  currentScore?: number;
  previousPassRate?: number;
  currentPassRate?: number;
  category?: string;
}

// --- Parity ---

export type ParityStatus = 'Y' | 'N' | 'P' | 'n/a';

export interface ParityFeature {
  name: string;
  testRef?: string;
  results: Record<string, ParityStatus>;
}

export interface ParityCategory {
  name: string;
  features: ParityFeature[];
}

export interface ParityScorecard {
  pathId: string;
  score: number;
  total: number;
  percentage: number;
  assessment: string;
}

export interface ParityReport {
  categories: ParityCategory[];
  scorecards: ParityScorecard[];
  gaps: ParityGap[];
}

export interface ParityGap {
  feature: string;
  category: string;
  pathId: string;
  status: ParityStatus;
}

// --- Coverage ---

export interface CoverageReport {
  paths: CoveragePathReport[];
}

export interface CoveragePathReport {
  pathId: string;
  testedTools: string[];
  untestedTools: string[];
  totalTools: number;
  coveragePercent: number;
}

// --- Eval Report ---

export interface EvalReport {
  name: string;
  timestamp: string;
  duration: number;
  results: EvalResult[];
  summary: EvalSummary;
  regressions: Regression[];
  stubSummary?: StubSummary;
  coverage?: CoverageReport;
  parity?: ParityReport;
}

export interface EvalSummary {
  total: number;
  passed: number;
  failed: number;
  passRate: number;
  averageAggregate: number;
  averageDimensions: EvalDimensions;
  judgeErrors: number;
  byCategory: Record<string, CategorySummary>;
  byPath: Record<string, PathSummary>;
}

export interface CategorySummary {
  total: number;
  passed: number;
  passRate: number;
  averageAggregate: number;
}

export interface PathSummary {
  total: number;
  passed: number;
  passRate: number;
  averageAggregate: number;
}

export interface StubSummary {
  total: number;
  byType: Record<StubClassification, number>;
  fakePromiseTools: string[];
  autoFailed: number;
}

// --- Config Types ---

export interface VaeConfig {
  version: string;
  name: string;
  paths: PathConfig[];
  auth?: AuthConfig;
  evaluation: EvaluationConfig;
  toolAliases?: Record<string, string[]>;
  parity?: ParityConfig;
  cases?: EvalCase[];
  casesFile?: string;
  toolCatalog?: Record<string, string[]>;
  reporters?: ReporterConfig[];
}

export interface PathConfig {
  id: string;
  type: 'text' | 'voice';
  connection: ConnectionConfig;
}

export interface ConnectionConfig {
  endpoint?: string;
  auth?: {
    type: 'bearer' | 'cookie' | 'custom';
    token?: string;
    cookie?: string;
    headers?: Record<string, string>;
  };
  apiKey?: string;
  model?: string;
  voice?: string;
}

export interface AuthConfig {
  roles?: Record<string, RoleCredentials>;
}

export interface RoleCredentials {
  endpoint: string;
  email: string;
  password: string;
}

export interface EvaluationConfig {
  judges: JudgeConfig[];
  thresholds: {
    perDimension: number;
    aggregate: number;
  };
  weights: EvalDimensions;
}

export interface JudgeConfig {
  type: 'llm' | 'regex' | 'composite';
  config: {
    model?: string;
    temperature?: number;
    patterns?: Record<string, string>;
  };
}

export interface ParityConfig {
  paths: string[];
  categories: {
    name: string;
    features: { name: string; testRef?: string }[];
  }[];
}

export interface ReporterConfig {
  type: 'json' | 'junit' | 'markdown' | 'badge';
  output?: string;
}

// --- SSE Events ---

export interface SSEEvent {
  event: string;
  data: unknown;
}

export interface SSEDeltaEvent {
  content?: string;
  text?: string;
}

export interface SSEToolStartEvent {
  name: string;
  id: string;
}

export interface SSEToolResultEvent {
  name: string;
  id?: string;
  success: boolean;
  result?: unknown;
  error?: string;
}

// --- Runner Options ---

export interface RunnerOptions {
  delay: number;
  timeout: number;
  retries: number;
  target: number;
  concurrency: number;
  saveBaseline: boolean;
  filterPath?: string;
  filterCategory?: string;
  filterTool?: string;
  showCoverage: boolean;
}
