import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';

const CLAUDE_EXE_REL = join('@anthropic-ai', 'claude-code', 'bin', 'claude.exe');

function isUsableExecutable(filePath: string): boolean {
  if (!existsSync(filePath)) {
    return false;
  }
  if (process.platform !== 'win32' || !filePath.toLowerCase().endsWith('.exe')) {
    return true;
  }
  try {
    execFileSync(filePath, ['--version'], { stdio: 'ignore', timeout: 10_000 });
    return true;
  } catch {
    return false;
  }
}

function addCandidate(candidates: string[], filePath: string): void {
  if (!candidates.includes(filePath)) {
    candidates.push(filePath);
  }
}

function candidatesFromPathShims(): string[] {
  const candidates: string[] = [];
  try {
    const lines = execFileSync('where', ['claude'], {
      encoding: 'utf8',
      timeout: 10_000,
      windowsHide: true,
    }).trim().split(/\r?\n/);

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) {
        continue;
      }
      if (/\.exe$/i.test(trimmed)) {
        addCandidate(candidates, trimmed);
      }
      addCandidate(candidates, join(dirname(trimmed), 'node_modules', CLAUDE_EXE_REL));
    }
  } catch {
    // `where` unavailable or claude not on PATH
  }
  return candidates;
}

/**
 * On Windows, claude-agent-acp may resolve a bundled SDK binary that fails to
 * execute (spawn EFTYPE). Prefer the full Claude Code CLI when available.
 */
export function resolveClaudeCodeExecutable(): string | undefined {
  if (process.env.CLAUDE_CODE_EXECUTABLE) {
    return process.env.CLAUDE_CODE_EXECUTABLE;
  }
  if (process.platform !== 'win32') {
    return undefined;
  }

  const candidates: string[] = [
    ...candidatesFromPathShims(),
    join(dirname(process.execPath), 'node_modules', CLAUDE_EXE_REL),
  ];

  try {
    const globalRoot = execFileSync('npm', ['root', '-g'], {
      encoding: 'utf8',
      timeout: 10_000,
      windowsHide: true,
    }).trim();
    addCandidate(candidates, join(globalRoot, CLAUDE_EXE_REL));
  } catch {
    // npm not on PATH in extension host
  }

  const appData = process.env.APPDATA;
  if (appData) {
    addCandidate(candidates, join(appData, 'npm', 'node_modules', CLAUDE_EXE_REL));
  }

  const nvmHome = process.env.NVM_HOME;
  if (nvmHome) {
    addCandidate(candidates, join(nvmHome, 'node_modules', CLAUDE_EXE_REL));
  }

  for (const candidate of candidates) {
    if (isUsableExecutable(candidate)) {
      return candidate;
    }
  }

  return undefined;
}

export function usesClaudeAgentAcp(config: { args?: string[] }): boolean {
  return (config.args ?? []).some((arg) => arg.includes('claude-agent-acp'));
}
