/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */
import type {
  EvalCase,
  EvalDimensions,
  EvalResult,
  EvaluationConfig,
  ToolResult,
} from '../types.js';
import { judgeResponse } from './judges/llm-judge.js';
import { compositeJudge } from './judges/composite-judge.js';

/**
 * Evaluate a single case response using configured judges.
 */
export async function evaluate(
  evalCase: EvalCase,
  responseText: string,
  toolResults: ToolResult[],
  config: EvaluationConfig,
  aliases: Record<string, string[]>,
  latencyMs: number
): Promise<EvalResult> {
  let judgeResult;

  if (config.judges.length === 1) {
    judgeResult = await judgeResponse(
      evalCase,
      responseText,
      toolResults,
      config.judges[0],
      aliases
    );
  } else {
    judgeResult = await compositeJudge(
      evalCase,
      responseText,
      toolResults,
      config.judges,
      aliases
    );
  }

  const aggregate = computeAggregate(
    judgeResult.dimensions,
    config.weights
  );

  const allDimensionsPass = Object.entries(
    judgeResult.dimensions
  ).every(([_, score]) => score >= config.thresholds.perDimension);

  const passed =
    allDimensionsPass &&
    aggregate >= config.thresholds.aggregate &&
    !judgeResult.judgeError;

  // Stub auto-fail: if case was pre-tagged AND judge agrees
  const stubAutoFailed =
    evalCase.stubClassification &&
    evalCase.stubClassification !== 'real' &&
    judgeResult.stubClassification &&
    judgeResult.stubClassification !== 'real';

  return {
    id: `${evalCase.id}-${Date.now()}`,
    caseId: evalCase.id,
    path: evalCase.path,
    category: evalCase.category,
    message: evalCase.message,
    description: evalCase.description,
    passed: stubAutoFailed ? false : passed,
    aggregate,
    dimensions: judgeResult.dimensions,
    expectedTool: evalCase.expectedTool,
    expectedBehavior: evalCase.expectedBehavior,
    actualTool: toolResults[0]?.name,
    actualToolCount: toolResults.length,
    responseText,
    toolResults,
    stubClassification: judgeResult.stubClassification,
    stubAutoFailed: stubAutoFailed || false,
    judgeError: judgeResult.judgeError,
    judgeErrorType: judgeResult.judgeErrorType,
    latencyMs,
    timestamp: new Date().toISOString(),
  };
}

function computeAggregate(
  dims: EvalDimensions,
  weights: EvalDimensions
): number {
  return (
    dims.tool_selection * weights.tool_selection +
    dims.relevance * weights.relevance +
    dims.compliance * weights.compliance +
    dims.hallucination * weights.hallucination
  );
}
