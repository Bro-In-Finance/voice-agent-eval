/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { EvalReport, ReporterConfig } from '../types.js';
import { DEFAULT_REPORT_FILE } from '../config/defaults.js';

export function writeJsonReport(
  report: EvalReport,
  config?: ReporterConfig
): string {
  const output = config?.output || `${DEFAULT_REPORT_FILE}.json`;
  const path = resolve(output);
  writeFileSync(path, JSON.stringify(report, null, 2));
  return path;
}
