import { getAgentConfigs, getAgentNames, setAgentConfigs } from '@acp-mobile/shared';
import { getConfig } from './config';
import { printAgentList } from '../ui/format';

/** Sync in-memory agent configs from the CLI config file */
export function syncAgentConfigs(): void {
  const cliConfig = getConfig();
  setAgentConfigs(cliConfig.agents);
}

export async function agentList(options?: { activeAgent?: string }): Promise<void> {
  syncAgentConfigs();
  const configs = getAgentConfigs();
  const cliConfig = getConfig();
  printAgentList(configs, {
    defaultAgent: cliConfig.defaultAgent,
    activeAgent: options?.activeAgent,
  });
}

export function getConfiguredAgentNames(): string[] {
  syncAgentConfigs();
  return getAgentNames();
}
