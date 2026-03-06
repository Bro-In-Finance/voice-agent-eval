#!/usr/bin/env node
/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */
import { Command } from 'commander';
import chalk from 'chalk';
import { registerRunCommand } from '../src/cli/commands/run.js';
import { registerInitCommand } from '../src/cli/commands/init.js';
import { registerParityCommand } from '../src/cli/commands/parity.js';
import { registerValidateCommand } from '../src/cli/commands/validate.js';

const program = new Command();

program
  .name('vae')
  .description(
    'voice-agent-eval — test and evaluate AI voice agents'
  )
  .version('0.1.0')
  .hook('preAction', () => {
    console.log(
      chalk.bold('voice-agent-eval') +
        chalk.dim(' v0.1.0 | Bro In Finance Ltd')
    );
  });

registerRunCommand(program);
registerInitCommand(program);
registerParityCommand(program);
registerValidateCommand(program);

program.parse();
