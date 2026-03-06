/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { EvalResult, Regression } from '../types.js';
import {
  BASELINE_FILE,
  SCORE_DROP_THRESHOLD,
  CATEGORY_DROP_THRESHOLD,
} from '../config/defaults.js';

interface BaselineData {
  results: EvalResult[];
  timestamp: string;
}

export async function loadBaseline(): Promise<EvalResult[] | null> {
  const path = resolve(BASELINE_FILE);
  if (!existsSync(path)) return null;

  try {
    const raw = readFileSync(path, 'utf-8');
    const data: BaselineData = JSON.parse(raw);
    return data.results;
  } catch {
    return null;
  }
}

export async function saveBaseline(
  results: EvalResult[]
): Promise<void> {
  const data: BaselineData = {
    results,
    timestamp: new Date().toISOString(),
  };
  writeFileSync(
    resolve(BASELINE_FILE),
    JSON.stringify(data, null, 2)
  );
}

/**
 * Detect regressions between baseline and current results.
 */
export function detectRegressions(
  baseline: EvalResult[],
  current: EvalResult[]
): Regression[] {
  const regressions: Regression[] = [];

  // Build lookup by case ID
  const baseMap = new Map<string, EvalResult>();
  for (const r of baseline) {
    baseMap.set(r.caseId, r);
  }

  // Case-level regression detection
  for (const curr of current) {
    const base = baseMap.get(curr.caseId);
    if (!base) continue;

    // Pass → fail flip
    if (base.passed && !curr.passed) {
      regressions.push({
        caseId: curr.caseId,
        type: 'pass_to_fail',
        previousScore: base.aggregate,
        currentScore: curr.aggregate,
      });
    }

    // Score drop > threshold
    if (
      base.aggregate - curr.aggregate > SCORE_DROP_THRESHOLD &&
      !regressions.some(
        (r) =>
          r.caseId === curr.caseId && r.type === 'pass_to_fail'
      )
    ) {
      regressions.push({
        caseId: curr.caseId,
        type: 'score_drop',
        previousScore: base.aggregate,
        currentScore: curr.aggregate,
      });
    }
  }

  // Category-level regression detection
  const baseCategories = groupByCategory(baseline);
  const currCategories = groupByCategory(current);

  for (const [cat, baseResults] of baseCategories) {
    const currResults = currCategories.get(cat);
    if (!currResults) continue;

    const basePR =
      baseResults.filter((r) => r.passed).length / baseResults.length;
    const currPR =
      currResults.filter((r) => r.passed).length / currResults.length;

    if (basePR - currPR > CATEGORY_DROP_THRESHOLD) {
      regressions.push({
        caseId: `category:${cat}`,
        type: 'category_drop',
        previousPassRate: basePR,
        currentPassRate: currPR,
        category: cat,
      });
    }
  }

  return regressions;
}

function groupByCategory(
  results: EvalResult[]
): Map<string, EvalResult[]> {
  const map = new Map<string, EvalResult[]>();
  for (const r of results) {
    if (!map.has(r.category)) map.set(r.category, []);
    map.get(r.category)!.push(r);
  }
  return map;
}
