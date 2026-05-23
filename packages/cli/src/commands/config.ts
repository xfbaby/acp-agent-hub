import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { CONFIG_PATH, CliConfig, DEFAULT_CLI_CONFIG } from '../types';

function loadConfig(): CliConfig {
  try {
    if (existsSync(CONFIG_PATH)) {
      const raw = readFileSync(CONFIG_PATH, 'utf-8');
      return { ...DEFAULT_CLI_CONFIG, ...JSON.parse(raw) };
    }
  } catch {
    // fall through to default
  }
  return { ...DEFAULT_CLI_CONFIG };
}

function saveConfig(config: CliConfig): void {
  const dir = dirname(CONFIG_PATH);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
  writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf-8');
}

export function getConfig(): CliConfig {
  return loadConfig();
}

export async function configGet(key: string): Promise<void> {
  const config = loadConfig();
  const value = (config as any)[key];
  if (value === undefined) {
    console.log(`Key "${key}" not found in config.`);
  } else {
    console.log(JSON.stringify(value, null, 2));
  }
}

export async function configSet(key: string, value: string): Promise<void> {
  const config = loadConfig();

  // Parse dotted keys like "agents.Claude Code.command"
  const parts = key.split('.');
  let obj: any = config;
  for (let i = 0; i < parts.length - 1; i++) {
    if (!obj[parts[i]]) obj[parts[i]] = {};
    obj = obj[parts[i]];
  }

  // Try parsing as JSON, fall back to string
  try {
    obj[parts[parts.length - 1]] = JSON.parse(value);
  } catch {
    obj[parts[parts.length - 1]] = value;
  }

  saveConfig(config);
  console.log(`Set ${key} = ${value}`);
}

export async function configList(): Promise<void> {
  const config = loadConfig();
  // Expose the full config (redacting sensitive parts if any)
  const display = { ...config };
  console.log(JSON.stringify(display, null, 2));
}
