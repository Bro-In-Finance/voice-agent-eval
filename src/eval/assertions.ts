/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */
import type { EvalCase, ToolResult } from '../types.js';

/**
 * Quick pre-judge assertions that can short-circuit evaluation.
 */
export function preJudgeAssert(
  evalCase: EvalCase,
  responseText: string,
  toolResults: ToolResult[]
): { skip: boolean; reason?: string } {
  // If expectedToolCount specified, check count
  if (
    evalCase.expectedToolCount !== undefined &&
    toolResults.length !== evalCase.expectedToolCount
  ) {
    return {
      skip: false,
      reason: `Expected ${evalCase.expectedToolCount} tool calls, got ${toolResults.length}`,
    };
  }

  return { skip: false };
}
