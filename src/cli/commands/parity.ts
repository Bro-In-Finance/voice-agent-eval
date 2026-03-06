/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */
import type { Command } from 'commander';
import { writeFileSync } from 'node:fs';
import { loadConfig } from '../../config/loader.js';
import { TestRunner } from '../../runner/test-runner.js';
import { analyzeParty } from '../../parity/parity-engine.js';
import { renderParityMarkdown } from '../../parity/matrix-renderer.js';
import { logger } from '../../utils/logger.js';

export function registerParityCommand(program: Command): void {
  program
    .command('parity [config]')
    .description('Run cross-path parity analysis')
    .option('--output <file>', 'Output file', 'parity-matrix.md')
    .action(async (configFile: string | undefined, opts) => {
      const configPath = configFile || 'vae.config.yaml';

      try {
        const config = await loadConfig(configPath);

        if (!config.parity) {
          logger.error(
            'No parity configuration found. Add a "parity" section to your config.'
          );
          process.exit(1);
        }

        logger.info('Running tests for parity analysis...');
        const runner = new TestRunner(config);
        const report = await runner.run();

        const parity = analyzeParty(
          report.results,
          config.parity
        );
        const markdown = renderParityMarkdown(parity);

        writeFileSync(opts.output, markdown);
        logger.success(`Parity matrix written to ${opts.output}`);

        // Print scorecard
        console.log('');
        logger.header('Parity Scorecard');
        for (const sc of parity.scorecards) {
          logger.info(
            `${sc.pathId}: ${sc.percentage}% — ${sc.assessment}`
          );
        }

        if (parity.gaps.length > 0) {
          console.log('');
          logger.warn(
            `${parity.gaps.length} gap(s) detected:`
          );
          for (const gap of parity.gaps) {
            logger.dim(
              `  - ${gap.feature} (${gap.category}) — ${gap.pathId}: ${gap.status}`
            );
          }
        } else {
          logger.success('No parity gaps detected!');
        }
      } catch (err) {
        logger.error(
          err instanceof Error ? err.message : String(err)
        );
        process.exit(1);
      }
    });
}
