import type { ContentBlock } from '@agentclientprotocol/sdk';
import { bold, cyan, dim, gray, green } from './colors';

/** Merge streaming text chunks into one string. */
export function mergeTextBlocks(blocks: ContentBlock[]): string {
  return blocks
    .filter((block) => block.type === 'text')
    .map((block) => block.text ?? '')
    .join('');
}

function formatInlineMarkdown(line: string): string {
  return line
    .replace(/\*\*(.+?)\*\*/g, (_, text: string) => bold(text))
    .replace(/`([^`]+)`/g, (_, text: string) => cyan(text));
}

function wrapLine(text: string, width: number): string[] {
  if (width < 20 || text.length <= width) {
    return [text];
  }
  const lines: string[] = [];
  let rest = text;
  while (rest.length > width) {
    let breakAt = rest.lastIndexOf(' ', width);
    if (breakAt <= 0) {
      breakAt = width;
    }
    lines.push(rest.slice(0, breakAt).trimEnd());
    rest = rest.slice(breakAt).trimStart();
  }
  if (rest.length > 0) {
    lines.push(rest);
  }
  return lines;
}

/** Render markdown-ish assistant text for the terminal. */
export function renderMarkdownTerminal(
  text: string,
  writeLine: (line: string) => void,
  options?: { indent?: number; maxWidth?: number },
): void {
  const indent = options?.indent ?? 0;
  const prefix = ' '.repeat(indent);
  const maxWidth = Math.max(
    40,
    (options?.maxWidth ?? (process.stdout.columns || 80)) - indent - 2,
  );

  const lines = text.replace(/\r\n/g, '\n').split('\n');
  let inCodeBlock = false;

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();

    if (line.startsWith('```')) {
      inCodeBlock = !inCodeBlock;
      writeLine(prefix + gray(line));
      continue;
    }

    if (inCodeBlock) {
      for (const wrapped of wrapLine(line, maxWidth - 2)) {
        writeLine(prefix + dim('  ' + wrapped));
      }
      continue;
    }

    if (/^#{1,6}\s/.test(line)) {
      const heading = line.replace(/^#{1,6}\s*/, '');
      writeLine('');
      writeLine(prefix + bold(heading));
      continue;
    }

    if (/^[\-*]\s/.test(line) || /^\d+\.\s/.test(line)) {
      for (const wrapped of wrapLine(formatInlineMarkdown(line), maxWidth)) {
        writeLine(prefix + wrapped);
      }
      continue;
    }

    if (line.trim() === '') {
      writeLine('');
      continue;
    }

    for (const wrapped of wrapLine(formatInlineMarkdown(line), maxWidth)) {
      writeLine(prefix + wrapped);
    }
  }
}

export function renderContentBlock(
  block: ContentBlock,
  writeLine: (line: string) => void,
): void {
  switch (block.type) {
    case 'text':
      if (block.text?.trim()) {
        renderMarkdownTerminal(block.text, writeLine, { indent: 2 });
      }
      break;

    case 'image':
      writeLine(gray(`  [Image: ${block.mimeType}]`));
      break;

    case 'audio':
      writeLine(gray(`  [Audio: ${block.mimeType}]`));
      break;

    case 'resource_link':
      writeLine(gray(`  [Resource: ${block.uri}]`));
      break;

    case 'resource': {
      const resource = block.resource;
      const uri = resource?.uri || '(unknown)';
      const text = (resource as { text?: string }).text;
      if (text) {
        writeLine(gray(`  --- Resource: ${uri} ---`));
        renderMarkdownTerminal(text, writeLine, { indent: 4 });
        writeLine(gray('  --- End Resource ---'));
      } else {
        writeLine(gray(`  [Embedded Resource: ${uri}]`));
      }
      break;
    }
  }
}

export function renderAssistantMessage(
  blocks: ContentBlock[],
  writeLine: (line: string) => void,
): void {
  const merged = mergeTextBlocks(blocks).trim();
  const nonTextBlocks = blocks.filter((block) => block.type !== 'text');

  if (!merged && nonTextBlocks.length === 0) {
    return;
  }

  writeLine('');
  writeLine(green('Assistant'));
  writeLine(gray('  ' + '─'.repeat(Math.min(48, (process.stdout.columns || 60) - 4))));

  if (merged) {
    renderMarkdownTerminal(merged, writeLine, { indent: 2 });
  }

  for (const block of nonTextBlocks) {
    renderContentBlock(block, writeLine);
  }

  writeLine('');
}

export function renderUserMessage(text: string, writeLine: (line: string) => void): void {
  writeLine('');
  writeLine(cyan('You'));
  for (const line of text.split('\n')) {
    writeLine('  ' + line);
  }
  writeLine('');
}
