/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */
import chalk from 'chalk';

export const logger = {
  info: (msg: string) => console.log(chalk.blue('i'), msg),
  success: (msg: string) => console.log(chalk.green('✓'), msg),
  fail: (msg: string) => console.log(chalk.red('✗'), msg),
  warn: (msg: string) => console.log(chalk.yellow('!'), msg),
  error: (msg: string) => console.error(chalk.red('ERROR'), msg),
  dim: (msg: string) => console.log(chalk.dim(msg)),
  header: (msg: string) =>
    console.log(`\n${chalk.bold.white(msg)}\n${'─'.repeat(60)}`),
  progress: (
    index: number,
    total: number,
    id: string,
    score: number,
    desc: string,
    passed: boolean,
    elapsed: number,
    stub?: string
  ) => {
    const icon = passed ? chalk.green('✓') : chalk.red('✗');
    const scoreStr = passed
      ? chalk.green(score.toFixed(2))
      : chalk.red(score.toFixed(2));
    const stubStr = stub ? chalk.yellow(` [${stub}]`) : '';
    const truncDesc = desc.length > 50 ? desc.slice(0, 47) + '...' : desc;
    const remaining =
      index > 0 ? Math.round((elapsed / index) * (total - index)) : 0;

    console.log(
      `  ${icon} [${index}/${total}] ${id} (${scoreStr})${stubStr} — ${truncDesc} ` +
        chalk.dim(`[${elapsed}s elapsed, ~${remaining}s remaining]`)
    );
  },
};
