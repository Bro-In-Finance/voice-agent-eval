/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */
import type {
  EvalResult,
  ParityConfig,
  ParityReport,
  ParityCategory,
  ParityFeature,
  ParityGap,
  ParityScorecard,
  ParityStatus,
} from '../types.js';

/**
 * Run cross-path parity analysis.
 */
export function analyzeParty(
  results: EvalResult[],
  config: ParityConfig
): ParityReport {
  const resultMap = new Map<string, EvalResult>();
  for (const r of results) {
    resultMap.set(r.caseId, r);
  }

  const categories: ParityCategory[] = [];
  const gaps: ParityGap[] = [];

  for (const catConfig of config.categories) {
    const features: ParityFeature[] = [];

    for (const featureConfig of catConfig.features) {
      const featureResults: Record<string, ParityStatus> = {};

      for (const pathId of config.paths) {
        const testRef = featureConfig.testRef;
        if (!testRef) {
          featureResults[pathId] = 'n/a';
          continue;
        }

        // Find matching result for this path + test ref
        const matchingResults = results.filter(
          (r) =>
            r.path === pathId &&
            (r.caseId === testRef ||
              r.caseId.startsWith(testRef))
        );

        if (matchingResults.length === 0) {
          featureResults[pathId] = 'n/a';
        } else if (matchingResults.every((r) => r.passed)) {
          featureResults[pathId] = 'Y';
        } else if (matchingResults.some((r) => r.passed)) {
          featureResults[pathId] = 'P';
        } else {
          featureResults[pathId] = 'N';
        }
      }

      features.push({
        name: featureConfig.name,
        testRef: featureConfig.testRef,
        results: featureResults,
      });

      // Detect gaps: a feature is Y on some path but N on another
      const hasY = Object.values(featureResults).includes('Y');
      for (const [pathId, status] of Object.entries(
        featureResults
      )) {
        if (hasY && (status === 'N' || status === 'P')) {
          gaps.push({
            feature: featureConfig.name,
            category: catConfig.name,
            pathId,
            status,
          });
        }
      }
    }

    categories.push({ name: catConfig.name, features });
  }

  // Compute scorecards
  const scorecards: ParityScorecard[] = config.paths.map(
    (pathId) => {
      let total = 0;
      let passed = 0;

      for (const cat of categories) {
        for (const feat of cat.features) {
          const status = feat.results[pathId];
          if (status === 'n/a') continue;
          total++;
          if (status === 'Y') passed++;
          else if (status === 'P') passed += 0.5;
        }
      }

      const percentage = total > 0 ? (passed / total) * 100 : 100;
      let assessment: string;
      if (percentage >= 100) assessment = 'Feature-complete';
      else if (percentage >= 80) assessment = 'Minor gaps';
      else if (percentage >= 50) assessment = 'Significant gaps';
      else assessment = 'Major gaps';

      return {
        pathId,
        score: passed,
        total,
        percentage: Math.round(percentage),
        assessment,
      };
    }
  );

  return { categories, scorecards, gaps };
}
