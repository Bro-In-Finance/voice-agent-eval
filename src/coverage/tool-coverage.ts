/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */
import type {
  EvalResult,
  CoverageReport,
  CoveragePathReport,
} from '../types.js';

/**
 * Compute tool coverage: which tools have test cases vs total tool catalog.
 */
export function computeCoverage(
  results: EvalResult[],
  toolCatalog: Record<string, string[]>
): CoverageReport {
  // Group results by path
  const byPath = new Map<string, EvalResult[]>();
  for (const r of results) {
    if (!byPath.has(r.path)) byPath.set(r.path, []);
    byPath.get(r.path)!.push(r);
  }

  const paths: CoveragePathReport[] = [];

  for (const [pathId, pathResults] of byPath) {
    // Collect tested tools (from expectedTool and actualTool)
    const testedTools = new Set<string>();
    for (const r of pathResults) {
      if (r.expectedTool) testedTools.add(r.expectedTool);
      if (r.actualTool) testedTools.add(r.actualTool);
    }

    // Get catalog tools for this path
    const catalogTools = toolCatalog[pathId] || [];
    const untestedTools = catalogTools.filter(
      (t) => !testedTools.has(t)
    );

    const totalTools = Math.max(catalogTools.length, testedTools.size);

    paths.push({
      pathId,
      testedTools: [...testedTools],
      untestedTools,
      totalTools,
      coveragePercent:
        totalTools > 0 ? (testedTools.size / totalTools) * 100 : 100,
    });
  }

  return { paths };
}
