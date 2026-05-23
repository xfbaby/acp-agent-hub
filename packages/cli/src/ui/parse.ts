/** Parse a shell-like argument string respecting "..." and '...' quotes. */
export function parseQuotedArgs(input: string): string[] {
  const args: string[] = [];
  let i = 0;
  const s = input.trim();

  while (i < s.length) {
    while (i < s.length && /\s/.test(s[i])) {
      i++;
    }
    if (i >= s.length) {
      break;
    }

    const quote = s[i];
    if (quote === '"' || quote === "'") {
      i++;
      let value = '';
      while (i < s.length && s[i] !== quote) {
        value += s[i++];
      }
      if (i < s.length && s[i] === quote) {
        i++;
      }
      args.push(value);
      continue;
    }

    let value = '';
    while (i < s.length && !/\s/.test(s[i])) {
      value += s[i++];
    }
    args.push(value);
  }

  return args;
}

export function parseSlashLine(line: string): { cmd: string; args: string[] } {
  const trimmed = line.slice(1).trim();
  if (!trimmed) {
    return { cmd: '', args: [] };
  }

  const firstSpace = trimmed.search(/\s/);
  if (firstSpace === -1) {
    return { cmd: trimmed.toLowerCase(), args: [] };
  }

  const cmd = trimmed.slice(0, firstSpace).toLowerCase();
  const rest = trimmed.slice(firstSpace + 1);
  return { cmd, args: parseQuotedArgs(rest) };
}

/** Match agent name when args may be split (`Claude` + `Code`) or quoted. */
export function resolveAgentName(
  args: string[],
  knownAgents: string[],
): { name: string; rest: string[] } | null {
  if (args.length === 0) {
    return null;
  }

  for (let count = args.length; count >= 1; count--) {
    const candidate = args.slice(0, count).join(' ');
    if (knownAgents.includes(candidate)) {
      return { name: candidate, rest: args.slice(count) };
    }
  }

  return { name: args[0], rest: args.slice(1) };
}
