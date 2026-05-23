import { Command } from 'commander';
import {
  AgentManager,
  ConnectionManager,
  SessionManager,
  SessionUpdateHandler,
  SessionStore,
  setAgentConfigs,
} from '@acp-mobile/shared';
import type { ClientCapabilities } from '@acp-mobile/shared';
import { ClientSideConnection, ndJsonStream, PROTOCOL_VERSION } from '@agentclientprotocol/sdk';
import type { Agent, Client } from '@agentclientprotocol/sdk';
import { ChildProcess } from 'node:child_process';
import { Readable, Writable } from 'node:stream';

import { startRepl } from './repl';
import { chatOnce } from './commands/chat';
import { agentList, syncAgentConfigs } from './commands/agent';
import { sessionList, sessionShow } from './commands/session';
import { configGet, configSet, configList, getConfig } from './commands/config';
import { CliFileSystemHandler } from './adapters/fs-adapter';
import { CliTerminalHandler } from './adapters/terminal';
import { CliClientImpl } from './adapters/cli-client';

const version = '0.1.0';

/**
 * Create a fully-wired CLI session manager.
 * Unlike the shared package's minimal ConnectionManager, this wires up the
 * CliClientImpl to handle incoming agent requests (fs, terminal, permissions).
 */
function createSessionManager(): SessionManager {
  syncAgentConfigs();

  const agentManager = new AgentManager();
  const sessionUpdateHandler = new SessionUpdateHandler();
  const fsHandler = new CliFileSystemHandler(process.cwd());
  const terminalHandler = new CliTerminalHandler();
  const config = getConfig();
  const clientImpl = new CliClientImpl(fsHandler, terminalHandler, sessionUpdateHandler, config.autoApprove);

  // Custom ConnectionManager that creates a proper ClientSideConnection
  // with our CliClientImpl as the handler for incoming agent requests
  const connectionManager = new (class extends ConnectionManager {
    async connect(agentId: string, process: ChildProcess): Promise<any> {
      if (!process.stdout || !process.stdin) {
        throw new Error('Agent process missing stdio streams');
      }

      const readable = Readable.toWeb(process.stdout) as ReadableStream<Uint8Array>;
      const writable = Writable.toWeb(process.stdin) as WritableStream<Uint8Array>;
      const stream = ndJsonStream(writable, readable);

      const connection = new ClientSideConnection(
        (agent: Agent) => {
          clientImpl.setAgent(agent);
          return clientImpl;
        },
        stream,
      );

      const initResponse = await connection.initialize({
        protocolVersion: PROTOCOL_VERSION,
        clientInfo: { name: 'acp-cli', version },
        clientCapabilities: {
          fs: { readTextFile: true, writeTextFile: true },
          terminal: true,
        } satisfies ClientCapabilities,
      });

      const info = { connection, client: clientImpl, initResponse };
      (this as any).connections.set(agentId, info);
      return info;
    }
  })(
    // clientFactory is not used since we override connect()
    () => ({} as Client),
    { name: 'acp-cli', version },
    { fs: { readTextFile: true, writeTextFile: true }, terminal: true },
  );

  const sessionManager = new SessionManager(agentManager, connectionManager, sessionUpdateHandler);
  const store = new SessionStore();
  sessionManager.setHistoryStore(store);

  return sessionManager;
}

export function createProgram(): Command {
  const program = new Command();

  program
    .name('acp')
    .description('ACP Client CLI — connect to any ACP-compatible AI coding agent')
    .version(version);

  // ── repl (default) ────────────────────────────────
  program
    .command('repl', { isDefault: true })
    .description('Start interactive REPL chat session')
    .argument('[agent]', 'Agent to auto-connect on startup')
    .action(async (agent?: string) => {
      const manager = createSessionManager();
      await startRepl({ sessionManager: manager, defaultAgent: agent });
    });

  // ── chat ──────────────────────────────────────────
  program
    .command('chat')
    .description('Send a one-shot message to an agent')
    .argument('<agent>', 'Agent name')
    .argument('<message...>', 'Message to send')
    .action(async (agent: string, message: string[]) => {
      const manager = createSessionManager();
      await chatOnce(manager, agent, message.join(' '));
      manager.dispose();
    });

  // ── agent ─────────────────────────────────────────
  const agentCmd = program
    .command('agent')
    .alias('agents')
    .description('Manage agents');

  agentCmd
    .command('list')
    .alias('ls')
    .description('List available agents')
    .action(() => agentList());

  // Top-level shortcut (avoid `acp list` being parsed as `repl list`)
  program
    .command('list')
    .description('List available agents (shortcut for `acp agent list`)')
    .action(() => agentList());

  // ── session ───────────────────────────────────────
  const sessionCmd = program
    .command('session')
    .alias('sessions')
    .description('Manage sessions');

  sessionCmd
    .command('list')
    .description('List sessions for an agent')
    .argument('<agent>', 'Agent name')
    .action(async (agent: string) => {
      const manager = createSessionManager();
      await sessionList(manager, agent);
      manager.dispose();
    });

  sessionCmd
    .command('show')
    .description('Show session details')
    .argument('<agent>', 'Agent name')
    .argument('<session-id>', 'Session ID')
    .action(async (agent: string, sessionId: string) => {
      const manager = createSessionManager();
      await sessionShow(manager, agent, sessionId);
      manager.dispose();
    });

  // ── config ────────────────────────────────────────
  const configCmd = program
    .command('config')
    .description('Manage CLI configuration');

  configCmd
    .command('get')
    .description('Get a config value')
    .argument('<key>', 'Config key (e.g. defaultAgent)')
    .action(configGet);

  configCmd
    .command('set')
    .description('Set a config value')
    .argument('<key>', 'Config key (e.g. agents.Claude Code.command)')
    .argument('<value>', 'Config value (JSON or string)')
    .action(configSet);

  configCmd
    .command('list')
    .description('Show all config')
    .action(configList);

  return program;
}
