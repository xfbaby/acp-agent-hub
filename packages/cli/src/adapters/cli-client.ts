import type {
  Client,
  Agent,
  RequestPermissionRequest,
  RequestPermissionResponse,
  SessionNotification,
  WriteTextFileRequest,
  WriteTextFileResponse,
  ReadTextFileRequest,
  ReadTextFileResponse,
  CreateTerminalRequest,
  CreateTerminalResponse,
  TerminalOutputRequest,
  TerminalOutputResponse,
  WaitForTerminalExitRequest,
  WaitForTerminalExitResponse,
  KillTerminalRequest,
  KillTerminalResponse,
  ReleaseTerminalRequest,
  ReleaseTerminalResponse,
} from '@agentclientprotocol/sdk';

import type { SessionUpdateHandler } from '@acp-mobile/shared';
import { CliFileSystemHandler } from './fs-adapter';
import { CliTerminalHandler } from './terminal';

/**
 * ACP Client implementation for CLI.
 * Handles incoming agent requests (file system, terminal, permissions, session updates).
 */
export class CliClientImpl implements Client {
  private agent: Agent | null = null;

  constructor(
    private readonly fsHandler: CliFileSystemHandler,
    private readonly terminalHandler: CliTerminalHandler,
    private readonly sessionUpdateHandler: SessionUpdateHandler,
    private readonly autoApprove: 'ask' | 'allowAll' = 'ask',
  ) {}

  setAgent(agent: Agent): void {
    this.agent = agent;
  }

  // ── Session Update ──────────────────────────────

  async sessionUpdate(params: SessionNotification): Promise<void> {
    this.sessionUpdateHandler.handleUpdate(params);
  }

  // ── Permission Requests ─────────────────────────

  async requestPermission(params: RequestPermissionRequest): Promise<RequestPermissionResponse> {
    if (this.autoApprove === 'allowAll') {
      const allow = params.options.find(
        o => o.kind === 'allow_once' || o.kind === 'allow_always',
      );
      if (allow) {
        return { outcome: { outcome: 'selected', optionId: allow.optionId } };
      }
    }

    const title = params.toolCall?.title || 'Permission Request';
    console.log(`\n⚠  ${title}`);
    for (const opt of params.options) {
      console.log(`  [${opt.optionId}] ${opt.kind}: ${opt.name}`);
    }

    return new Promise<RequestPermissionResponse>((resolve) => {
      const rl = require('node:readline').createInterface({
        input: process.stdin,
        output: process.stdout,
      });
      rl.question('Choose option (or leave empty to cancel): ', (answer: string) => {
        rl.close();
        const trimmed = answer.trim();
        if (!trimmed) {
          resolve({ outcome: { outcome: 'cancelled' } });
          return;
        }
        const selected = params.options.find(o => o.optionId === trimmed);
        if (selected) {
          resolve({ outcome: { outcome: 'selected', optionId: selected.optionId } });
        } else {
          resolve({ outcome: { outcome: 'cancelled' } });
        }
      });
    });
  }

  // ── File System ─────────────────────────────────

  async writeTextFile(params: WriteTextFileRequest): Promise<WriteTextFileResponse> {
    await this.fsHandler.writeTextFile(params.path, params.content);
    return {};
  }

  async readTextFile(params: ReadTextFileRequest): Promise<ReadTextFileResponse> {
    const content = await this.fsHandler.readTextFile(params.path);
    return { content };
  }

  // ── Terminal ────────────────────────────────────

  async createTerminal(params: CreateTerminalRequest): Promise<CreateTerminalResponse> {
    const result = await this.terminalHandler.executeCommand(
      [params.command, ...(params.args || [])].join(' '),
      params.cwd || undefined,
    );
    return { terminalId: `term_${Date.now()}` };
  }

  async terminalOutput(params: TerminalOutputRequest): Promise<TerminalOutputResponse> {
    // CLI terminals are one-shot — no output buffering between calls
    return { output: '', truncated: false };
  }

  async waitForTerminalExit(params: WaitForTerminalExitRequest): Promise<WaitForTerminalExitResponse> {
    return { exitCode: 0 };
  }

  async killTerminal(params: KillTerminalRequest): Promise<KillTerminalResponse> {
    return {};
  }

  async releaseTerminal(params: ReleaseTerminalRequest): Promise<ReleaseTerminalResponse> {
    return {};
  }
}
