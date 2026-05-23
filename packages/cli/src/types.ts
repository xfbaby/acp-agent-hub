/** CLI configuration persisted to ~/.config/acp/config.json */
export interface CliConfig {
  /** Default agent name to auto-connect on startup */
  defaultAgent?: string;
  /** Auto-approve permission policy */
  autoApprove: 'ask' | 'allowAll';
  /** Default working directory for agent sessions */
  defaultWorkingDirectory: string;
  /** Whether to log ACP protocol traffic to stderr */
  logTraffic: boolean;
  /** Per-agent configuration */
  agents: Record<string, AgentCliEntry>;
}

export interface AgentCliEntry {
  command: string;
  args?: string[];
  env?: Record<string, string>;
  displayName?: string;
}

export const DEFAULT_CLI_CONFIG: CliConfig = {
  autoApprove: 'ask',
  defaultWorkingDirectory: process.cwd(),
  logTraffic: false,
  agents: {},
};

import { homedir } from 'node:os';
import { join } from 'node:path';

export const CONFIG_PATH = join(homedir(), '.config', 'acp', 'config.json');

export interface ReplContext {
  currentAgent: string | null;
  currentSessionId: string | null;
}

export interface StreamingChunk {
  type: 'text' | 'tool_use' | 'error' | 'done';
  content?: string;
  toolName?: string;
  toolInput?: string;
}
