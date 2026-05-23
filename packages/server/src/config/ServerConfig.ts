import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { AgentConfigEntry } from '@acp-mobile/shared';

export interface ServerConfig {
  port: number;
  host: string;
  agents: Record<string, AgentConfigEntry>;
  autoApprovePermissions: 'ask' | 'allowAll';
}

const DEFAULT_AGENTS: Record<string, AgentConfigEntry> = {
  'Claude Code': {
    command: 'npx',
    args: ['@agentclientprotocol/claude-agent-acp@latest'],
    env: {},
  },
  'Gemini CLI': {
    command: 'npx',
    args: ['@google/gemini-cli@latest', '--experimental-acp'],
    env: {},
  },
  'GitHub Copilot': {
    command: 'npx',
    args: ['@github/copilot-language-server@latest', '--acp'],
    env: {},
  },
};

export function loadConfig(configPath?: string): ServerConfig {
  const defaults: ServerConfig = {
    port: parseInt(process.env.ACP_SERVER_PORT || '3100', 10),
    host: process.env.ACP_SERVER_HOST || '0.0.0.0',
    agents: { ...DEFAULT_AGENTS },
    autoApprovePermissions: 'ask',
  };

  const path = configPath || process.env.ACP_SERVER_CONFIG;
  if (path && existsSync(path)) {
    try {
      const raw = readFileSync(resolve(path), 'utf-8');
      const file: Partial<ServerConfig> = JSON.parse(raw);
      if (file.port !== undefined) defaults.port = file.port;
      if (file.host !== undefined) defaults.host = file.host;
      if (file.agents !== undefined) defaults.agents = { ...file.agents };
      if (file.autoApprovePermissions !== undefined) {
        defaults.autoApprovePermissions = file.autoApprovePermissions;
      }
    } catch (e) {
      console.error('Failed to load server config, using defaults:', e);
    }
  }

  return defaults;
}
