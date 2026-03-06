/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */
import type { Command } from 'commander';
import { validateConfig } from '../../config/loader.js';
import { logger } from '../../utils/logger.js';

export function registerValidateCommand(program: Command): void {
  program
    .command('validate <config>')
    .description('Validate a config file without running tests')
    .action((configFile: string) => {
      const result = validateConfig(configFile);

      if (result.valid) {
        logger.success(`Config is valid: ${configFile}`);
      } else {
        logger.error(`Config validation failed: ${configFile}`);
        for (const err of result.errors || []) {
          logger.dim(`  - ${err}`);
        }
        process.exit(1);
      }
    });
}
