/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */
import type {
  EvalCase,
  EvalReport,
  EvalResult,
  EvalSummary,
  RunnerOptions,
  StubSummary,
  VaeConfig,
  CategorySummary,
  PathSummary,
  EvalDimensions,
} from '../types.js';
import { TextClient } from '../clients/text-client.js';
import { VoiceClient } from '../clients/voice-client.js';
import { HttpClient } from '../clients/http-client.js';
import { evaluate } from '../eval/evaluator.js';
import { detectRegressions, loadBaseline, saveBaseline } from '../regression/detector.js';
import { computeCoverage } from '../coverage/tool-coverage.js';
import { logger } from '../utils/logger.js';
import { DEFAULT_RUNNER_OPTIONS, SESSION_REFRESH_INTERVAL } from '../config/defaults.js';

export class TestRunner {
  private config: VaeConfig;
  private options: RunnerOptions;
  private httpClient: HttpClient;

  constructor(config: VaeConfig, options?: Partial<RunnerOptions>) {
    this.config = config;
    this.options = { ...DEFAULT_RUNNER_OPTIONS, ...options };
    // Derive base URL from first text path
    const firstTextPath = config.paths.find((p) => p.type === 'text');
    const baseUrl = firstTextPath?.connection.endpoint
      ? new URL(firstTextPath.connection.endpoint).origin
      : '';
    this.httpClient = new HttpClient(baseUrl, config.auth);
  }

  async run(): Promise<EvalReport> {
    const startTime = Date.now();
    let cases = this.config.cases || [];

    // Apply filters
    if (this.options.filterPath) {
      cases = cases.filter((c) => c.path === this.options.filterPath);
    }
    if (this.options.filterCategory) {
      cases = cases.filter(
        (c) => c.category === this.options.filterCategory
      );
    }
    if (this.options.filterTool) {
      cases = cases.filter(
        (c) => c.expectedTool === this.options.filterTool
      );
    }

    if (cases.length === 0) {
      logger.warn('No test cases match the current filters.');
      return this.buildReport([], startTime);
    }

    logger.info(
      `Running ${cases.length} scenarios across ${this.config.paths.length} path(s)...`
    );

    const results: EvalResult[] = [];
    const total = cases.length;

    if (this.options.concurrency <= 1) {
      // Sequential execution
      for (let i = 0; i < cases.length; i++) {
        // Session refresh
        if (
          i > 0 &&
          i % SESSION_REFRESH_INTERVAL === 0 &&
          cases[i].role
        ) {
          await this.httpClient.refreshSession(cases[i].role!);
        }

        const result = await this.runCase(cases[i]);
        results.push(result);

        const elapsed = Math.round((Date.now() - startTime) / 1000);
        logger.progress(
          i + 1,
          total,
          result.caseId,
          result.aggregate,
          result.description || result.message,
          result.passed,
          elapsed,
          result.stubClassification !== 'real'
            ? result.stubClassification
            : undefined
        );

        // Inter-request delay
        if (i < cases.length - 1 && this.options.delay > 0) {
          await sleep(this.options.delay);
        }
      }
    } else {
      // Concurrent execution
      const chunks = chunkArray(cases, this.options.concurrency);
      let completed = 0;

      for (const chunk of chunks) {
        const chunkResults = await Promise.all(
          chunk.map((c) => this.runCase(c))
        );

        for (const result of chunkResults) {
          results.push(result);
          completed++;
          const elapsed = Math.round(
            (Date.now() - startTime) / 1000
          );
          logger.progress(
            completed,
            total,
            result.caseId,
            result.aggregate,
            result.description || result.message,
            result.passed,
            elapsed,
            result.stubClassification !== 'real'
              ? result.stubClassification
              : undefined
          );
        }

        if (this.options.delay > 0) {
          await sleep(this.options.delay);
        }
      }
    }

    return this.buildReport(results, startTime);
  }

  private async runCase(evalCase: EvalCase): Promise<EvalResult> {
    const pathConfig = this.config.paths.find(
      (p) => p.id === evalCase.path
    );
    if (!pathConfig) {
      return this.errorResult(
        evalCase,
        `Path "${evalCase.path}" not found in config`
      );
    }

    // Get session for role if needed
    let sessionCookie: string | undefined;
    if (evalCase.role) {
      try {
        sessionCookie = await this.httpClient.getSession(
          evalCase.role
        );
      } catch (err) {
        return this.errorResult(
          evalCase,
          `Auth failed for role "${evalCase.role}": ${err instanceof Error ? err.message : String(err)}`
        );
      }
    }

    const headers = this.httpClient.buildHeaders(
      pathConfig.connection.auth,
      sessionCookie
    );
    const timeout =
      evalCase.timeout || this.options.timeout;

    // Execute with retries for empty responses
    for (
      let attempt = 0;
      attempt <= this.options.retries;
      attempt++
    ) {
      let responseText = '';
      let toolResults: import('../types.js').ToolResult[] = [];
      let latencyMs = 0;
      let error: string | undefined;

      if (pathConfig.type === 'text') {
        const client = new TextClient(
          pathConfig.connection,
          headers
        );
        const response = await client.send(
          evalCase.message,
          timeout
        );
        responseText = response.responseText;
        toolResults = response.toolResults;
        latencyMs = response.latencyMs;
        error = response.error;
      } else if (pathConfig.type === 'voice') {
        const client = new VoiceClient(
          pathConfig.connection,
          headers
        );
        const response = await client.send(
          evalCase.message,
          timeout
        );
        responseText = response.transcript;
        toolResults = response.toolResults;
        latencyMs = response.latencyMs;
        error = response.error;
      }

      if (error) {
        return this.errorResult(evalCase, error, latencyMs);
      }

      // Retry on empty response
      if (
        responseText.length === 0 &&
        toolResults.length === 0 &&
        attempt < this.options.retries
      ) {
        await sleep(1000 * (attempt + 1));
        continue;
      }

      // Evaluate
      return evaluate(
        evalCase,
        responseText,
        toolResults,
        this.config.evaluation,
        this.config.toolAliases || {},
        latencyMs
      );
    }

    return this.errorResult(
      evalCase,
      'Empty response after all retries'
    );
  }

  private errorResult(
    evalCase: EvalCase,
    error: string,
    latencyMs = 0
  ): EvalResult {
    return {
      id: `${evalCase.id}-${Date.now()}`,
      caseId: evalCase.id,
      path: evalCase.path,
      category: evalCase.category,
      message: evalCase.message,
      description: evalCase.description,
      passed: false,
      aggregate: 0,
      dimensions: {
        tool_selection: 0,
        relevance: 0,
        compliance: 0,
        hallucination: 0,
      },
      expectedTool: evalCase.expectedTool,
      expectedBehavior: evalCase.expectedBehavior,
      responseText: '',
      toolResults: [],
      latencyMs,
      timestamp: new Date().toISOString(),
      judgeError: true,
      judgeErrorType: error,
    };
  }

  private async buildReport(
    results: EvalResult[],
    startTime: number
  ): Promise<EvalReport> {
    const duration = Date.now() - startTime;
    const summary = this.computeSummary(results);

    // Regression detection
    const baseline = await loadBaseline();
    const regressions = baseline
      ? detectRegressions(baseline, results)
      : [];

    if (this.options.saveBaseline) {
      await saveBaseline(results);
      logger.info('Baseline saved.');
    }

    if (regressions.length > 0) {
      logger.warn(`${regressions.length} regression(s) detected!`);
    }

    // Stub summary
    const stubSummary = this.computeStubSummary(results);

    // Coverage
    const coverage = this.options.showCoverage
      ? computeCoverage(results, this.config.toolCatalog || {})
      : undefined;

    return {
      name: this.config.name,
      timestamp: new Date().toISOString(),
      duration,
      results,
      summary,
      regressions,
      stubSummary,
      coverage,
    };
  }

  private computeSummary(results: EvalResult[]): EvalSummary {
    const passed = results.filter((r) => r.passed).length;
    const judgeErrors = results.filter((r) => r.judgeError).length;

    const byCategory: Record<string, CategorySummary> = {};
    const byPath: Record<string, PathSummary> = {};

    for (const r of results) {
      // By category
      if (!byCategory[r.category]) {
        byCategory[r.category] = {
          total: 0,
          passed: 0,
          passRate: 0,
          averageAggregate: 0,
        };
      }
      byCategory[r.category].total++;
      if (r.passed) byCategory[r.category].passed++;

      // By path
      if (!byPath[r.path]) {
        byPath[r.path] = {
          total: 0,
          passed: 0,
          passRate: 0,
          averageAggregate: 0,
        };
      }
      byPath[r.path].total++;
      if (r.passed) byPath[r.path].passed++;
    }

    // Compute pass rates and averages
    for (const cat of Object.values(byCategory)) {
      cat.passRate = cat.total > 0 ? cat.passed / cat.total : 0;
      cat.averageAggregate =
        results
          .filter((r) => r.category === Object.keys(byCategory).find(k => byCategory[k] === cat))
          .reduce((sum, r) => sum + r.aggregate, 0) /
        (cat.total || 1);
    }

    for (const [pathId, path] of Object.entries(byPath)) {
      path.passRate = path.total > 0 ? path.passed / path.total : 0;
      path.averageAggregate =
        results
          .filter((r) => r.path === pathId)
          .reduce((sum, r) => sum + r.aggregate, 0) /
        (path.total || 1);
    }

    const avgDims: EvalDimensions = {
      tool_selection: avg(results.map((r) => r.dimensions.tool_selection)),
      relevance: avg(results.map((r) => r.dimensions.relevance)),
      compliance: avg(results.map((r) => r.dimensions.compliance)),
      hallucination: avg(results.map((r) => r.dimensions.hallucination)),
    };

    return {
      total: results.length,
      passed,
      failed: results.length - passed,
      passRate: results.length > 0 ? passed / results.length : 0,
      averageAggregate: avg(results.map((r) => r.aggregate)),
      averageDimensions: avgDims,
      judgeErrors,
      byCategory,
      byPath,
    };
  }

  private computeStubSummary(results: EvalResult[]): StubSummary {
    const stubs = results.filter(
      (r) => r.stubClassification && r.stubClassification !== 'real'
    );
    const byType: Record<string, number> = {
      real: 0,
      navigation_stub: 0,
      fake_promise: 0,
      mock_data: 0,
      partial: 0,
    };

    for (const r of results) {
      const cls = r.stubClassification || 'real';
      byType[cls] = (byType[cls] || 0) + 1;
    }

    const fakePromiseTools = [
      ...new Set(
        stubs
          .filter((r) => r.stubClassification === 'fake_promise')
          .map((r) => r.actualTool || r.expectedTool || 'unknown')
      ),
    ];

    return {
      total: stubs.length,
      byType: byType as Record<import('../types.js').StubClassification, number>,
      fakePromiseTools,
      autoFailed: results.filter((r) => r.stubAutoFailed).length,
    };
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function chunkArray<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

function avg(nums: number[]): number {
  if (nums.length === 0) return 0;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}
