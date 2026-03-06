/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */
import type { Command } from 'commander';
import { loadConfig } from '../../config/loader.js';
import { TestRunner } from '../../runner/test-runner.js';
import { analyzeParty } from '../../parity/parity-engine.js';
import { renderParityMarkdown } from '../../parity/matrix-renderer.js';
import { generateReports } from '../../report/report-generator.js';
import { logger } from '../../utils/logger.js';
import type { RunnerOptions } from '../../types.js';

export function registerRunCommand(program: Command): void {
  program
    .command('run [config]')
    .description('Run evaluation suite')
    .option('--delay <ms>', 'Inter-request delay in ms', '2000')
    .option('--timeout <ms>', 'Per-case timeout in ms', '45000')
    .option('--retries <n>', 'Empty response retries', '2')
    .option(
      '--target <score>',
      'Minimum aggregate score to pass',
      '0.85'
    )
    .option(
      '--concurrency <n>',
      'Parallel test execution',
      '1'
    )
    .option(
      '--save-baseline',
      'Save results as regression baseline'
    )
    .option('--coverage', 'Show tool coverage per path')
    .option('--path <id>', 'Filter to specific path')
    .option('--category <name>', 'Filter by category')
    .option('--tool <name>', 'Filter by expected tool')
    .action(async (configFile: string | undefined, opts) => {
      const configPath = configFile || 'vae.config.yaml';

      try {
        const config = await loadConfig(configPath);

        const runnerOpts: Partial<RunnerOptions> = {
          delay: parseInt(opts.delay),
          timeout: parseInt(opts.timeout),
          retries: parseInt(opts.retries),
          target: parseFloat(opts.target),
          concurrency: parseInt(opts.concurrency),
          saveBaseline: opts.saveBaseline || false,
          showCoverage: opts.coverage || false,
          filterPath: opts.path,
          filterCategory: opts.category,
          filterTool: opts.tool,
        };

        const runner = new TestRunner(config, runnerOpts);
        const report = await runner.run();

        // Print summary
        console.log('');
        logger.header('Results');
        const pct = (report.summary.passRate * 100).toFixed(1);
        const icon =
          report.summary.passRate >= runnerOpts.target!
            ? '✓'
            : '✗';
        logger.info(
          `${icon} ${report.summary.passed}/${report.summary.total} passed (${pct}%)`
        );
        logger.info(
          `Average score: ${report.summary.averageAggregate.toFixed(3)}`
        );

        if (report.regressions.length > 0) {
          logger.warn(
            `${report.regressions.length} regression(s) detected`
          );
        }

        if (report.summary.judgeErrors > 0) {
          logger.warn(
            `${report.summary.judgeErrors} judge error(s)`
          );
        }

        // Parity analysis
        if (config.parity) {
          const parity = analyzeParty(
            report.results,
            config.parity
          );
          report.parity = parity;

          if (parity.gaps.length > 0) {
            logger.warn(
              `${parity.gaps.length} parity gap(s) detected`
            );
          }
        }

        // Coverage
        if (opts.coverage && report.coverage) {
          console.log('');
          logger.header('Tool Coverage');
          for (const p of report.coverage.paths) {
            logger.info(
              `${p.pathId}: ${p.coveragePercent.toFixed(0)}% (${p.testedTools.length}/${p.totalTools} tools)`
            );
            if (p.untestedTools.length > 0) {
              logger.dim(
                `  Untested: ${p.untestedTools.join(', ')}`
              );
            }
          }
        }

        // Generate reports
        const reporters = config.reporters || [{ type: 'json' as const }];
        console.log('');
        generateReports(report, reporters);

        // Exit code
        const passThreshold = runnerOpts.target || 0.85;
        if (report.summary.passRate < passThreshold) {
          process.exit(1);
        }
      } catch (err) {
        logger.error(
          err instanceof Error ? err.message : String(err)
        );
        process.exit(1);
      }
    });
}
