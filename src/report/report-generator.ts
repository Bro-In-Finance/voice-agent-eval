/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */
import type { EvalReport, ReporterConfig } from '../types.js';
import { writeJsonReport } from './json-reporter.js';
import { writeMarkdownReport } from './markdown-reporter.js';
import { writeJunitReport } from './junit-reporter.js';
import { writeBadge } from './badge-generator.js';
import { logger } from '../utils/logger.js';

/**
 * Generate all configured reports.
 */
export function generateReports(
  report: EvalReport,
  reporters: ReporterConfig[]
): string[] {
  const outputs: string[] = [];

  for (const config of reporters) {
    try {
      let path: string;
      switch (config.type) {
        case 'json':
          path = writeJsonReport(report, config);
          break;
        case 'markdown':
          path = writeMarkdownReport(report, config);
          break;
        case 'junit':
          path = writeJunitReport(report, config);
          break;
        case 'badge':
          path = writeBadge(report, config);
          break;
        default:
          logger.warn(`Unknown reporter type: ${config.type}`);
          continue;
      }
      outputs.push(path);
      logger.dim(`  Report: ${path}`);
    } catch (err) {
      logger.error(
        `Failed to generate ${config.type} report: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  return outputs;
}
