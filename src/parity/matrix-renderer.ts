/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */
import type { ParityReport } from '../types.js';

/**
 * Render a parity report as a markdown table.
 */
export function renderParityMarkdown(report: ParityReport): string {
  const lines: string[] = ['# Cross-Path Parity Matrix', ''];

  // Get all path IDs from first category
  const pathIds =
    report.categories[0]?.features[0]
      ? Object.keys(report.categories[0].features[0].results)
      : [];

  for (const category of report.categories) {
    lines.push(`## ${category.name}`, '');

    // Header row
    const headerCols = ['Feature', ...pathIds];
    lines.push(`| ${headerCols.join(' | ')} |`);
    lines.push(
      `| ${headerCols.map(() => '---').join(' | ')} |`
    );

    // Feature rows
    for (const feature of category.features) {
      const cols = [
        feature.name,
        ...pathIds.map((p) => feature.results[p] || 'n/a'),
      ];
      lines.push(`| ${cols.join(' | ')} |`);
    }

    lines.push('');
  }

  // Scorecard
  if (report.scorecards.length > 0) {
    lines.push('## Scorecard', '');
    lines.push('| Path | Score | Assessment |');
    lines.push('| --- | --- | --- |');

    for (const sc of report.scorecards) {
      lines.push(
        `| ${sc.pathId} | ${sc.percentage}% | ${sc.assessment} |`
      );
    }

    lines.push('');
  }

  // Gaps
  if (report.gaps.length > 0) {
    lines.push(`## Gaps (${report.gaps.length})`, '');
    for (const gap of report.gaps) {
      lines.push(
        `- **${gap.feature}** (${gap.category}) — ${gap.pathId}: ${gap.status}`
      );
    }
    lines.push('');
  } else {
    lines.push('## Gaps', '', 'No gaps detected.', '');
  }

  return lines.join('\n');
}
