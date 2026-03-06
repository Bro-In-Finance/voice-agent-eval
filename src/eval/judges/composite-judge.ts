/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */
import type {
  EvalCase,
  EvalDimensions,
  JudgeConfig,
  ToolResult,
} from '../../types.js';
import { judgeResponse, type JudgeResult } from './llm-judge.js';
import { regexJudge } from './regex-judge.js';

/**
 * Composite judge — combines multiple judge outputs with weighted merging.
 */
export async function compositeJudge(
  evalCase: EvalCase,
  responseText: string,
  toolResults: ToolResult[],
  judges: JudgeConfig[],
  aliases: Record<string, string[]> = {}
): Promise<JudgeResult> {
  const results: JudgeResult[] = [];

  for (const judge of judges) {
    if (judge.type === 'llm') {
      results.push(
        await judgeResponse(
          evalCase,
          responseText,
          toolResults,
          judge,
          aliases
        )
      );
    } else if (judge.type === 'regex') {
      const regexResult = regexJudge(responseText, judge);
      results.push({
        dimensions: {
          tool_selection: regexResult.dimensions.tool_selection ?? 0,
          relevance: regexResult.dimensions.relevance ?? 0,
          compliance: regexResult.dimensions.compliance ?? 0,
          hallucination: regexResult.dimensions.hallucination ?? 0,
        },
      });
    }
  }

  if (results.length === 0) {
    return {
      dimensions: {
        tool_selection: 0,
        relevance: 0,
        compliance: 0,
        hallucination: 0,
      },
      judgeError: true,
      judgeErrorType: 'NO_JUDGES',
    };
  }

  // Average across all judges
  const merged: EvalDimensions = {
    tool_selection: avg(results.map((r) => r.dimensions.tool_selection)),
    relevance: avg(results.map((r) => r.dimensions.relevance)),
    compliance: avg(results.map((r) => r.dimensions.compliance)),
    hallucination: avg(results.map((r) => r.dimensions.hallucination)),
  };

  // Use first LLM judge's stub classification
  const stubClassification = results.find(
    (r) => r.stubClassification
  )?.stubClassification;

  const hasJudgeError = results.some((r) => r.judgeError);

  return {
    dimensions: merged,
    stubClassification,
    judgeError: hasJudgeError,
    judgeErrorType: hasJudgeError
      ? results.find((r) => r.judgeError)?.judgeErrorType
      : undefined,
  };
}

function avg(nums: number[]): number {
  if (nums.length === 0) return 0;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}
