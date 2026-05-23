import type { AgentConfigEntry } from '@acp-mobile/shared';
import { bold, dim, gray } from './colors';

const BOX = {
  tl: '╭',
  tr: '╮',
  bl: '╰',
  br: '╯',
  h: '─',
  v: '│',
} as const;

function line(content: string, width: number): string {
  const inner = ` ${content} `.padEnd(width - 2);
  return `${BOX.v}${inner}${BOX.v}`;
}

function center(text: string, width: number): string {
  const pad = Math.max(0, width - 2 - text.length);
  const left = Math.floor(pad / 2);
  return ' '.repeat(left) + text + ' '.repeat(pad - left);
}

export function printBanner(title: string, subtitle?: string): void {
  const w = 52;
  console.log('');
  console.log(`${BOX.tl}${BOX.h.repeat(w - 2)}${BOX.tr}`);
  console.log(line(center(title, w - 2), w));
  if (subtitle) {
    console.log(line(center(subtitle, w - 2), w));
  }
  console.log(`${BOX.bl}${BOX.h.repeat(w - 2)}${BOX.br}`);
  console.log('');
}

export function printAgentList(
  agents: Record<string, AgentConfigEntry>,
  options?: { defaultAgent?: string; activeAgent?: string },
): void {
  const names = Object.keys(agents);
  if (names.length === 0) {
    printBanner('ACP Client', 'No agents configured');
    console.log('  Add an agent:');
    console.log('    acp config set agents.<name> \'{"command":"npx","args":["..."]}\'');
    console.log('');
    return;
  }

  printBanner('ACP Client', 'Available Agents');

  const nameWidth = Math.max(4, ...names.map((n) => (agents[n].displayName || n).length));
  const cmdWidth = Math.min(
    56,
    Math.max(7, ...names.map((n) => {
      const cfg = agents[n];
      return `${cfg.command} ${(cfg.args || []).join(' ')}`.length;
    })),
  );

  console.log(`  ${'#'.padEnd(3)} ${'Agent'.padEnd(nameWidth)}  Command`);
  console.log(`  ${'─'.repeat(3)} ${'─'.repeat(nameWidth)}  ${'─'.repeat(cmdWidth)}`);

  names.forEach((name, i) => {
    const cfg = agents[name];
    const label = cfg.displayName || name;
    const cmd = `${cfg.command} ${(cfg.args || []).join(' ')}`;
    const truncated = cmd.length > cmdWidth ? cmd.slice(0, cmdWidth - 1) + '…' : cmd;
    const tags: string[] = [];
    if (options?.defaultAgent === name) tags.push('default');
    if (options?.activeAgent === name) tags.push('active');
    const tagStr = tags.length > 0 ? ` ${gray(`(${tags.join(', ')})`)}` : '';
    console.log(
      `  ${String(i + 1).padEnd(3)} ${bold(label.padEnd(nameWidth))}  ${gray(truncated)}${tagStr}`,
    );
  });

  console.log('');
  console.log(`  ${gray('Quick start:')}`);
  console.log(`    acp repl "${names[0]}"`);
  console.log(`    acp chat "${names[0]}" "your question"`);
  console.log('');
}
