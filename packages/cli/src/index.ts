#!/usr/bin/env node

import './suppress-warnings';
import { createProgram } from './cli';

const program = createProgram();

async function main(): Promise<void> {
  await program.parseAsync(process.argv);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
