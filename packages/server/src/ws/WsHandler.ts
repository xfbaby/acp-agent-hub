import { WebSocket } from 'ws';
import { RelaySessionManager } from '../relay/RelaySessionManager';
import { getAgentConfigs, getAgentNames } from '@acp-mobile/shared';
import type { ClientMessage, ServerMessage, AgentInfo, PermissionOption } from './Protocol';

/**
 * Handles a single WebSocket client connection. Bridges the mobile app
 * to the relay session manager.
 */
export class WsHandler {
  private ws: WebSocket;
  private relay: RelaySessionManager;
  private alive = true;
  private removeSessionUpdateListener: () => void;

  constructor(ws: WebSocket, relay: RelaySessionManager) {
    this.ws = ws;
    this.relay = relay;

    // Forward session updates from relay to the WebSocket client
    const onSessionUpdate = (update: unknown) => {
      const sessionId = relay.getActiveSessionId();
      if (!sessionId) return;
      this.send({ type: 'sessionUpdate', update, sessionId });

      // Handle specific notification types from ACP
      const u = update as any;
      const type = u?.update?.sessionUpdate;
      if (type === 'config_option_update' && u?.update?.configOptions) {
        this.send({ type: 'configOptionsUpdate', configOptions: u.update.configOptions });
      }
    };
    relay.on('session-update', onSessionUpdate);
    this.removeSessionUpdateListener = () => relay.removeListener('session-update', onSessionUpdate);

    // Forward agent events
    relay.on('agent-connected', (name) => {
      this.send({ type: 'connected', agentName: name });
      this.sendState();
    });
    relay.on('agent-disconnected', () => {
      this.send({ type: 'disconnected' });
    });
    relay.on('agent-error', (_id, err) => {
      this.send({ type: 'error', message: err.message || String(err) });
    });
    relay.on('agent-closed', (_id, code) => {
      this.send({ type: 'disconnected' });
      if (code !== null && code !== 0) {
        this.send({ type: 'error', message: `Agent exited with code ${code}` });
      }
    });

    // Forward config changes
    relay.on('mode-changed', (_sid, _mode) => {
      const session = relay.getActiveSession();
      this.send({ type: 'modesUpdate', modes: session?.modes ?? null });
    });
    relay.on('model-changed', (_sid, _model) => {
      const session = relay.getActiveSession();
      this.send({ type: 'modelsUpdate', models: session?.models ?? null });
    });
    relay.on('config-options-changed', (_sid, opts) => {
      this.send({ type: 'configOptionsUpdate', configOptions: opts });
    });
    relay.on('session-info-changed', (_sid, update) => {
      if (update?.title !== undefined) {
        this.send({ type: 'sessionInfoUpdate', title: update.title ?? null });
      }
    });

    // Session loading
    relay.on('session-load-start', () => this.send({ type: 'loadSessionStart' }));
    relay.on('session-load-end', (_sid, _name, ok) => {
      this.send({ type: 'loadSessionEnd', ok });
    });
    relay.on('clear-chat', () => this.send({ type: 'clearChat' }));

    // Permission requests
    relay.on('permission-request', (evt) => {
      const sessionId = relay.getActiveSessionId();
      if (!sessionId) return;
      const options: PermissionOption[] = evt.options.map((o: { optionId: string; name: string; kind: string }) => ({
        optionId: o.optionId,
        name: o.name,
        kind: o.kind,
      }));
      this.send({
        type: 'permissionRequest',
        sessionId,
        options,
        title: evt.title,
      });
    });

    // Wire up incoming messages
    ws.on('message', (data) => {
      try {
        const msg: ClientMessage = JSON.parse(data.toString());
        this.handleMessage(msg);
      } catch (e) {
        this.send({ type: 'error', message: 'Invalid message format' });
      }
    });

    ws.on('close', () => {
      this.alive = false;
      this.cleanup();
    });

    ws.on('error', () => {
      this.alive = false;
      this.cleanup();
    });
  }

  private send(msg: ServerMessage): void {
    if (!this.alive || this.ws.readyState !== WebSocket.OPEN) return;
    try {
      this.ws.send(JSON.stringify(msg));
    } catch {
      // Client disconnected
    }
  }

  private sendState(): void {
    const session = this.relay.buildSessionState();
    this.send({
      type: 'state',
      activeSessionId: this.relay.getActiveSessionId(),
      session,
    });
  }

  private async handleMessage(msg: ClientMessage): Promise<void> {
    try {
      switch (msg.type) {
        case 'listAgents': {
          const names = getAgentNames();
          const configs = getAgentConfigs();
          const agents: AgentInfo[] = names.map(n => ({
            name: n,
            displayName: configs[n]?.displayName || n,
          }));
          this.send({ type: 'agents', agents });
          break;
        }

        case 'connect': {
          try {
            await this.relay.connectToAgent(msg.agentName);
            // State is sent via the 'agent-connected' event handler
          } catch (e: any) {
            this.send({ type: 'error', message: e.message || 'Failed to connect' });
          }
          break;
        }

        case 'disconnect': {
          const session = this.relay.getActiveSession();
          if (session) {
            await this.relay.disconnectAgent(session.agentName);
          }
          break;
        }

        case 'sendPrompt': {
          if (!msg.text.trim()) {
            this.send({ type: 'error', message: 'Prompt cannot be empty' });
            return;
          }
          this.send({ type: 'promptStart' });
          try {
            const response = await this.relay.sendPrompt(msg.text);
            this.send({ type: 'promptEnd', stopReason: response.stopReason, usage: response.usage });
            this.sendState();
          } catch (e: any) {
            this.send({ type: 'promptEnd', stopReason: 'error' });
            this.send({ type: 'error', message: e.message || 'Prompt failed' });
          }
          break;
        }

        case 'cancelTurn': {
          await this.relay.cancelTurn();
          break;
        }

        case 'setMode': {
          await this.relay.setMode(msg.modeId);
          break;
        }

        case 'setModel': {
          await this.relay.setModel(msg.modelId);
          break;
        }

        case 'setConfigOption': {
          await this.relay.setConfigOption(msg.configId, msg.value);
          break;
        }

        case 'newConversation': {
          await this.relay.newConversation();
          break;
        }

        case 'permissionResponse': {
          this.relay.resolvePermission({
            outcome: { outcome: 'selected', optionId: msg.optionId },
          });
          break;
        }

        case 'permissionCancel': {
          this.relay.resolvePermission({
            outcome: { outcome: 'cancelled' },
          });
          break;
        }

        case 'listSessions': {
          const sessions = await this.relay.listSessions(msg.agentName);
          this.send({
            type: 'sessions',
            sessions: sessions.map(s => ({
              sessionId: s.sessionId,
              title: s.title,
              firstPrompt: s.firstPrompt,
              createdAt: s.createdAt,
              lastActiveAt: s.lastActiveAt,
            })),
          });
          break;
        }

        case 'loadSession': {
          try {
            await this.relay.loadSession(msg.agentName, msg.sessionId);
          } catch (e: any) {
            this.send({ type: 'error', message: e.message || 'Failed to load session' });
          }
          break;
        }

        case 'resumeSession': {
          try {
            await this.relay.resumeSession(msg.agentName, msg.sessionId);
          } catch (e: any) {
            this.send({ type: 'error', message: e.message || 'Failed to resume session' });
          }
          break;
        }

        default: {
          this.send({ type: 'error', message: `Unknown message type` });
        }
      }
    } catch (e: any) {
      this.send({ type: 'error', message: e.message || 'Internal server error' });
    }
  }

  private cleanup(): void {
    this.alive = false;
    this.removeSessionUpdateListener();
    // Disconnect the agent when the mobile client disconnects
    const session = this.relay.getActiveSession();
    if (session) {
      this.relay.disconnectAgent(session.agentName).catch(() => {});
    }
  }

  isAlive(): boolean {
    return this.alive;
  }
}
