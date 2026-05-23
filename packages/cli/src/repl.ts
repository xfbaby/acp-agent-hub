import * as readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import type { SessionManager, SessionUpdateListener } from '@acp-mobile/shared';
import type { ContentBlock } from '@agentclientprotocol/sdk';
import { agentList, getConfiguredAgentNames, syncAgentConfigs } from './commands/agent';
import { renderAssistantMessage, renderUserMessage } from './ui/renderer';
import { startSpinner } from './ui/spinner';
import { printBanner } from './ui/format';
import { parseSlashLine, resolveAgentName } from './ui/parse';

interface ReplOptions {
  sessionManager: SessionManager;
  defaultAgent?: string;
}

const SLASH_COMMANDS: Array<{ cmd: string; desc: string }> = [
  { cmd: '/help', desc: 'Show this help message' },
  { cmd: '/agents', desc: 'List available agents' },
  { cmd: '/connect <agent> [msg]', desc: 'Connect to an agent (optional first message)' },
  { cmd: '/disconnect', desc: 'Disconnect current agent' },
  { cmd: '/new', desc: 'Start a new conversation' },
  { cmd: '/mode [id]', desc: 'View or set agent mode' },
  { cmd: '/model [id]', desc: 'View or set agent model' },
  { cmd: '/info', desc: 'Show current session info' },
  { cmd: '/exit', desc: 'Exit the REPL' },
];

function showHelp(): void {
  console.log('\nACP Chat REPL — Slash Commands:');
  console.log('─'.repeat(40));
  for (const { cmd, desc } of SLASH_COMMANDS) {
    console.log(`  ${cmd.padEnd(20)} ${desc}`);
  }
  console.log('─'.repeat(40));
  console.log('Type your message and press Enter to send.');
  console.log('  Example: /connect "Claude Code" "你是谁"\n');
}

async function sendReplPrompt(
  sessionManager: SessionManager,
  sessionId: string,
  text: string,
): Promise<void> {
  const responseBlocks: ContentBlock[] = [];
  const updateListener: SessionUpdateListener = (notification) => {
    if (notification.update?.sessionUpdate === 'agent_message_chunk') {
      const chunk = notification.update as any;
      if (chunk.content) {
        responseBlocks.push(chunk.content);
      }
    }
  };

  const sessionUpdateHandler = (sessionManager as any).sessionUpdateHandler;
  if (sessionUpdateHandler?.addListener) {
    sessionUpdateHandler.addListener(updateListener);
  }

  try {
    sessionManager.recordFirstPrompt(sessionId, text);

    const spinner = await startSpinner('Thinking...');
    const response = await sessionManager.sendPrompt(sessionId, text);
    spinner.stop('');

    if (responseBlocks.length > 0) {
      renderAssistantMessage(responseBlocks, (out) => console.log(out));
    }

    if (responseBlocks.length === 0) {
      console.log(`[Done: ${response.stopReason}]`);
    }

    sessionManager.touchHistory(sessionId);
  } catch (e: any) {
    console.error(`\nError: ${e.message}`);
  } finally {
    if (sessionUpdateHandler?.removeListener) {
      sessionUpdateHandler.removeListener(updateListener);
    }
  }
}

export async function startRepl(options: ReplOptions): Promise<void> {
  const { sessionManager } = options;
  let agentName: string | null = options.defaultAgent || null;
  syncAgentConfigs();

  printBanner('ACP Client', 'Interactive CLI Chat');
  console.log('  Type \x1b[36m/help\x1b[0m for commands · \x1b[36m/agents\x1b[0m to list agents\n');

  if (agentName) {
    try {
      const session = await sessionManager.connectToAgent(agentName);
      console.log(`  \x1b[32m✓\x1b[0m Connected to \x1b[1m${session.agentDisplayName}\x1b[0m \x1b[90m(${session.sessionId.slice(0, 8)}…)\x1b[0m\n`);
    } catch (e: any) {
      console.error(`  \x1b[31m✗\x1b[0m Failed to connect to \x1b[1m${agentName}\x1b[0m: ${e.message}`);
      console.error(`  \x1b[90mTip: run \x1b[0macp list\x1b[90m to see available agents\x1b[0m\n`);
      agentName = null;
    }
  }

  const rl = readline.createInterface({ input, output, prompt: '' });

  const getPrompt = (): string => {
    const name = agentName || 'no-agent';
    return `\x1b[36m${name}\x1b[0m> `;
  };

  while (true) {
    const raw = await rl.question(getPrompt());
    const line = raw.trim();
    if (!line) continue;

    if (line.startsWith('/')) {
      const { cmd, args } = parseSlashLine(line);

      switch (cmd) {
        case 'exit':
        case 'quit':
          console.log('Goodbye!');
          sessionManager.dispose();
          rl.close();
          return;

        case 'help':
          showHelp();
          continue;

        case 'agents':
          await agentList({ activeAgent: agentName ?? undefined });
          continue;

        case 'connect': {
          const resolved = resolveAgentName(args, getConfiguredAgentNames());
          if (!resolved) {
            console.log('Usage: /connect <agent> [message]');
            console.log('  Example: /connect "Claude Code" "你是谁"');
            continue;
          }

          const { name, rest } = resolved;
          const spinner = await startSpinner(`Connecting to ${name}...`);
          try {
            const session = await sessionManager.connectToAgent(name);
            agentName = name;
            spinner.stop(`Connected to ${session.agentDisplayName}`);
            console.log(`Session: ${session.sessionId}\n`);

            if (rest.length > 0) {
              const message = rest.join(' ');
              renderUserMessage(message, (out) => console.log(out));
              await sendReplPrompt(sessionManager, session.sessionId, message);
            }
          } catch (e: any) {
            spinner.stop(`Failed: ${e.message}`);
          }
          continue;
        }

        case 'disconnect': {
          if (agentName) {
            await sessionManager.disconnectAgent(agentName);
            console.log(`Disconnected from ${agentName}`);
            agentName = null;
          } else {
            console.log('No agent connected.');
          }
          continue;
        }

        case 'new': {
          if (!agentName) {
            console.log('No agent connected. Use /connect first.');
            continue;
          }
          const session = await sessionManager.newConversation();
          if (session) {
            console.log('New conversation started.\n');
          }
          continue;
        }

        case 'mode': {
          if (!agentName) {
            console.log('No agent connected.');
            continue;
          }
          const session = sessionManager.getActiveSession();
          if (!session) {
            console.log('No active session.');
            continue;
          }
          const modeId = args[0];
          if (!modeId) {
            if (session.modes?.availableModes) {
              console.log('Available modes:');
              for (const m of session.modes.availableModes) {
                const marker = (m as any).id === session.modes?.currentModeId ? ' *' : '';
                console.log(`  ${(m as any).id || m.name}${marker}`);
              }
            } else {
              console.log('No mode information available.');
            }
            continue;
          }
          try {
            await sessionManager.setMode(session.sessionId, modeId);
            console.log(`Mode set to ${modeId}`);
          } catch (e: any) {
            console.error(`Failed to set mode: ${e.message}`);
          }
          continue;
        }

        case 'model': {
          if (!agentName) {
            console.log('No agent connected.');
            continue;
          }
          const session = sessionManager.getActiveSession();
          if (!session) {
            console.log('No active session.');
            continue;
          }
          const modelId = args[0];
          if (!modelId) {
            if (session.models?.availableModels) {
              console.log('Available models:');
              for (const m of session.models.availableModels) {
                const marker = m.modelId === session.models?.currentModelId ? ' *' : '';
                console.log(`  ${m.name} (${m.modelId})${marker}`);
              }
            } else {
              console.log('No model information available.');
            }
            continue;
          }
          try {
            await sessionManager.setModel(session.sessionId, modelId);
            console.log(`Model set to ${modelId}`);
          } catch (e: any) {
            console.error(`Failed to set model: ${e.message}`);
          }
          continue;
        }

        case 'info': {
          const session = sessionManager.getActiveSession();
          if (!session) {
            console.log('No active session.');
            continue;
          }
          console.log(`Agent:     ${session.agentDisplayName}`);
          console.log(`Session:   ${session.sessionId}`);
          console.log(`CWD:       ${session.cwd}`);
          console.log(`Mode:      ${session.modes?.currentModeId || '(default)'}`);
          console.log(`Model:     ${session.models?.currentModelId || '(default)'}`);
          continue;
        }

        default:
          console.log(`Unknown command: ${cmd}. Type /help for available commands.`);
          continue;
      }
    }

    // Must have an active session to send messages
    if (!agentName) {
      console.log('No agent connected. Use /connect <name> first.\n');
      continue;
    }

    const session = sessionManager.getActiveSession();
    if (!session) {
      console.log('No active session. Try /connect first.\n');
      continue;
    }

    renderUserMessage(line, (out) => console.log(out));
    await sendReplPrompt(sessionManager, session.sessionId, line);
  }
}
