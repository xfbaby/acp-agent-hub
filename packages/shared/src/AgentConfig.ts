/**
 * Configuration for a single ACP agent.
 */
export interface AgentConfigEntry {
  /** Command to run (e.g., "npx"). */
  command: string;
  /** Command-line arguments. */
  args?: string[];
  /** Environment variables. */
  env?: Record<string, string>;
  /** Display name. */
  displayName?: string;
}

let _agentConfigs: Record<string, AgentConfigEntry> = {};

/**
 * Set agent configurations at runtime. The server calls this after loading
 * its config file. The mobile app never calls this — it receives agent info
 * from the server via WebSocket.
 */
export function setAgentConfigs(configs: Record<string, AgentConfigEntry>): void {
  _agentConfigs = { ...configs };
}

export function getAgentConfigs(): Record<string, AgentConfigEntry> {
  return _agentConfigs;
}

export function getAgentNames(): string[] {
  return Object.keys(_agentConfigs);
}

export function getAgentConfig(name: string): AgentConfigEntry | undefined {
  return _agentConfigs[name];
}
