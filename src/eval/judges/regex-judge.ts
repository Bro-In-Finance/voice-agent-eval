/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */
import type { EvalDimensions, JudgeConfig } from '../../types.js';

export interface RegexJudgeResult {
  dimensions: Partial<EvalDimensions>;
  matched: boolean;
}

/**
 * Pattern matching judge — simple regex-based assertions.
 */
export function regexJudge(
  responseText: string,
  config: JudgeConfig
): RegexJudgeResult {
  const patterns = config.config.patterns || {};
  let allMatched = true;

  for (const [_name, pattern] of Object.entries(patterns)) {
    const regex = new RegExp(pattern, 'i');
    if (!regex.test(responseText)) {
      allMatched = false;
    }
  }

  return {
    dimensions: {
      relevance: allMatched ? 1.0 : 0.0,
    },
    matched: allMatched,
  };
}
