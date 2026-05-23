import { spawn, ChildProcess } from 'node:child_process';
import { existsSync } from 'node:fs';
import { EventEmitter } from 'node:events';
import type { AgentConfigEntry } from './AgentConfig';
import { resolveClaudeCodeExecutable, usesClaudeAgentAcp } from './resolveClaudeExecutable';

function buildSpawnEnv(config: AgentConfigEntry): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env, ...(config.env || {}) };
  if (usesClaudeAgentAcp(config)) {
    if (env.CLAUDECODE) {
      delete env.CLAUDECODE;
    }
    if (!env.CLAUDE_CODE_EXECUTABLE) {
      const claudePath = resolveClaudeCodeExecutable();
      if (claudePath) {
        env.CLAUDE_CODE_EXECUTABLE = claudePath;
      }
    }
  }
  return env;
}

function shellEscape(arg: string): string {
  return `'${arg.replace(/'/g, "'\\''")}'`;
}

function resolveUnixShell(): { shell: string; useLoginFlag: boolean } {
  const userShell = process.env.SHELL;

  if (userShell) {
    const base = userShell.split('/').pop() || '';
    if (['zsh', 'bash', 'ksh'].includes(base)) {
      return { shell: userShell, useLoginFlag: true };
    }
    if (['fish', 'sh', 'dash'].includes(base)) {
      return { shell: userShell, useLoginFlag: false };
    }
  }

  if (existsSync('/bin/bash')) {
    return { shell: '/bin/bash', useLoginFlag: true };
  }
  if (existsSync('/usr/bin/bash')) {
    return { shell: '/usr/bin/bash', useLoginFlag: true };
  }
  return { shell: '/bin/sh', useLoginFlag: false };
}

export interface AgentInstance {
  id: string;
  name: string;
  process: ChildProcess;
  config: AgentConfigEntry;
}

export interface AgentStderrEvent {
  agentId: string;
  line: string;
}

export interface AgentErrorEvent {
  agentId: string;
  error: Error;
}

export interface AgentClosedEvent {
  agentId: string;
  code: number | null;
  signal: string | null;
}

export declare interface AgentManager {
  on(event: 'agent-stderr', listener: (evt: AgentStderrEvent) => void): this;
  on(event: 'agent-error', listener: (evt: AgentErrorEvent) => void): this;
  on(event: 'agent-closed', listener: (evt: AgentClosedEvent) => void): this;
  emit(event: 'agent-stderr', evt: AgentStderrEvent): boolean;
  emit(event: 'agent-error', evt: AgentErrorEvent): boolean;
  emit(event: 'agent-closed', evt: AgentClosedEvent): boolean;
}

/**
 * Manages spawning and killing ACP agent child processes.
 */
export class AgentManager extends EventEmitter {
  private agents: Map<string, AgentInstance> = new Map();
  private nextId = 1;

  spawnAgent(name: string, config: AgentConfigEntry, cwd?: string): AgentInstance {
    const id = `agent_${this.nextId++}`;

    const child = (() => {
      if (process.platform === 'win32') {
        return spawn(config.command, config.args || [], {
          stdio: ['pipe', 'pipe', 'pipe'],
          env: buildSpawnEnv(config),
          cwd: cwd || undefined,
          shell: true,
        });
      }

      const { shell, useLoginFlag } = resolveUnixShell();
      const commandStr = [config.command, ...(config.args || [])].map(shellEscape).join(' ');
      const shellArgs = useLoginFlag ? ['-l', '-c', commandStr] : ['-c', commandStr];

      return spawn(shell, shellArgs, {
        stdio: ['pipe', 'pipe', 'pipe'],
        env: buildSpawnEnv(config),
        cwd: cwd || undefined,
      });
    })();

    const instance: AgentInstance = { id, name, process: child, config };
    this.agents.set(id, instance);

    child.stderr?.on('data', (data: Buffer) => {
      const line = data.toString().trim();
      if (line) {
        this.emit('agent-stderr', { agentId: id, line });
      }
    });

    child.on('error', (err) => {
      this.emit('agent-error', { agentId: id, error: err });
    });

    child.on('close', (code, signal) => {
      this.agents.delete(id);
      this.emit('agent-closed', { agentId: id, code, signal });
    });

    return instance;
  }

  killAgent(agentId: string): boolean {
    const instance = this.agents.get(agentId);
    if (!instance) {
      return false;
    }

    try {
      instance.process.kill('SIGTERM');
      setTimeout(() => {
        if (instance.process.exitCode === null) {
          instance.process.kill('SIGKILL');
        }
      }, 5000);
    } catch {
      // Process may already be dead.
    }

    this.agents.delete(agentId);
    return true;
  }

  getAgent(agentId: string): AgentInstance | undefined {
    return this.agents.get(agentId);
  }

  getRunningAgents(): AgentInstance[] {
    return Array.from(this.agents.values());
  }

  killAll(): void {
    for (const [id] of this.agents) {
      this.killAgent(id);
    }
  }

  dispose(): void {
    this.killAll();
    this.removeAllListeners();
  }
}
