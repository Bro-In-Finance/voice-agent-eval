/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { EvalReport, ReporterConfig } from '../types.js';
import { DEFAULT_REPORT_FILE } from '../config/defaults.js';

/**
 * Write a JUnit XML report compatible with CI test reporters.
 */
export function writeJunitReport(
  report: EvalReport,
  config?: ReporterConfig
): string {
  const output = config?.output || `${DEFAULT_REPORT_FILE}.xml`;
  const path = resolve(output);

  const escaped = (s: string) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const lines: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<testsuites name="${escaped(report.name)}" tests="${report.summary.total}" failures="${report.summary.failed}" time="${(report.duration / 1000).toFixed(3)}">`,
  ];

  // Group by category as test suites
  const byCategory = new Map<
    string,
    (typeof report.results)[number][]
  >();
  for (const r of report.results) {
    if (!byCategory.has(r.category))
      byCategory.set(r.category, []);
    byCategory.get(r.category)!.push(r);
  }

  for (const [category, results] of byCategory) {
    const failures = results.filter((r) => !r.passed).length;
    const time = results.reduce((s, r) => s + r.latencyMs, 0);

    lines.push(
      `  <testsuite name="${escaped(category)}" tests="${results.length}" failures="${failures}" time="${(time / 1000).toFixed(3)}">`
    );

    for (const r of results) {
      lines.push(
        `    <testcase name="${escaped(r.caseId)}" classname="${escaped(r.path)}.${escaped(r.category)}" time="${(r.latencyMs / 1000).toFixed(3)}">`
      );

      if (!r.passed) {
        const msg = r.judgeError
          ? `Judge error: ${r.judgeErrorType}`
          : `Score: ${r.aggregate.toFixed(3)} (tool=${r.dimensions.tool_selection.toFixed(2)}, rel=${r.dimensions.relevance.toFixed(2)}, comp=${r.dimensions.compliance.toFixed(2)}, hall=${r.dimensions.hallucination.toFixed(2)})`;
        lines.push(
          `      <failure message="${escaped(msg)}">${escaped(r.message)}</failure>`
        );
      }

      lines.push('    </testcase>');
    }

    lines.push('  </testsuite>');
  }

  lines.push('</testsuites>');

  writeFileSync(path, lines.join('\n'));
  return path;
}
