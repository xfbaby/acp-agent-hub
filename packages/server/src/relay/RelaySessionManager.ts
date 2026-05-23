import { EventEmitter } from 'node:events';
import {
  AgentManager,
  ConnectionManager,
  SessionManager,
  SessionUpdateHandler,
  MobileAcpClient,
  MobilePermissionHandler,
  SessionStore,
  setAgentConfigs,
  setLogger,
  type SessionInfo,
  type SessionManagerCallbacks,
} from '@acp-mobile/shared';
import type { ClientMessage, ServerMessage, SessionState } from '../ws/Protocol';
import { SessionDatabase } from '../persistence/Database';

export class RelaySessionManager extends EventEmitter {
  private agentManager: AgentManager;
  private connectionManager: ConnectionManager;
  private sessionUpdateHandler: SessionUpdateHandler;
  private permissionHandler: MobilePermissionHandler;
  private sessionManager: SessionManager;
  private sessionStore: SessionStore;
  private sessionDb: SessionDatabase;

  constructor(sessionDb: SessionDatabase) {
    super();
    this.sessionDb = sessionDb;

    this.agentManager = new AgentManager();
    this.sessionUpdateHandler = new SessionUpdateHandler();
    this.permissionHandler = new MobilePermissionHandler();
    this.sessionStore = new SessionStore();

    // Hydrate session store from SQLite
    this.sessionStore.hydrate(sessionDb.getAll());

    // Wire up the connection manager with a client factory
    this.connectionManager = new ConnectionManager(
      (agent) => {
        const client = new MobileAcpClient(this.permissionHandler, this.sessionUpdateHandler);
        client.setAgent(agent);
        return client;
      },
      { name: 'acp-mobile-server', version: '0.1.0' },
      {},  // No fs or terminal capabilities
    );

    const authCallbacks: Partial<SessionManagerCallbacks> = {
      getCwd: () => process.cwd(),
      pickAuthMethod: async (methods) => {
        // Auth is handled via permission-like flow to mobile.
        // For now, return the first method.
        return methods[0] ? { id: methods[0].id } : undefined;
      },
      confirmAuth: async () => true,
    };

    this.sessionManager = new SessionManager(
      this.agentManager,
      this.connectionManager,
      this.sessionUpdateHandler,
      authCallbacks,
    );
    this.sessionManager.setHistoryStore(this.sessionStore);

    // Forward session events
    this.sessionManager.on('agent-connected', (name) => this.emit('agent-connected', name));
    this.sessionManager.on('agent-disconnected', (name) => this.emit('agent-disconnected', name));
    this.sessionManager.on('agent-error', (id, err) => this.emit('agent-error', id, err));
    this.sessionManager.on('agent-closed', (id, code) => this.emit('agent-closed', id, code));
    this.sessionManager.on('active-session-changed', (id) => this.emit('active-session-changed', id));
    this.sessionManager.on('mode-changed', (sid, mode) => this.emit('mode-changed', sid, mode));
    this.sessionManager.on('model-changed', (sid, model) => this.emit('model-changed', sid, model));
    this.sessionManager.on('config-options-changed', (sid, opts) => this.emit('config-options-changed', sid, opts));
    this.sessionManager.on('available-commands-changed', (sid, cmds) => this.emit('available-commands-changed', sid, cmds));
    this.sessionManager.on('session-info-changed', (sid, update) => this.emit('session-info-changed', sid, update));
    this.sessionManager.on('session-load-start', (sid, name) => this.emit('session-load-start', sid, name));
    this.sessionManager.on('session-load-end', (sid, name, ok) => this.emit('session-load-end', sid, name, ok));
    this.sessionManager.on('clear-chat', () => this.emit('clear-chat'));

    // Persist session store changes to SQLite
    this.sessionStore.onChange(() => {
      // We use a simple approach: on each mutation, sync the entire store.
      // For a production server with many sessions, use incremental sync.
      const entries = this.sessionStore.dump();
      for (const entry of entries) {
        this.sessionDb.upsert(entry);
      }
    });

    // Forward permission requests
    this.permissionHandler.on('permission-request', (evt) => {
      this.emit('permission-request', evt);
    });

    // Forward session updates
    this.sessionUpdateHandler.addListener((update) => {
      this.emit('session-update', update);
    });
  }

  // ── Agent & session lifecycle ──

  async connectToAgent(agentName: string): Promise<SessionInfo> {
    const info = await this.sessionManager.connectToAgent(agentName);
    // Persist immediately
    this.sessionDb.upsert({
      agentName: info.agentName,
      cwd: info.cwd,
      sessionId: info.sessionId,
      title: info.title,
      createdAt: info.createdAt,
      lastActiveAt: new Date().toISOString(),
    });
    return info;
  }

  async disconnectAgent(agentName: string): Promise<void> {
    await this.sessionManager.disconnectAgent(agentName);
  }

  async newConversation(): Promise<SessionInfo | null> {
    return this.sessionManager.newConversation();
  }

  // ── Prompt ──

  async sendPrompt(text: string): Promise<{ stopReason: string; usage?: unknown }> {
    const sessionId = this.sessionManager.getActiveSessionId();
    if (!sessionId) throw new Error('No active session');
    const response = await this.sessionManager.sendPrompt(sessionId, text);
    this.sessionManager.recordFirstPrompt(sessionId, text);
    this.sessionManager.touchHistory(sessionId);
    this.sessionDb.touch(this.sessionManager.getActiveAgentName() || '', sessionId);
    return response;
  }

  async cancelTurn(): Promise<void> {
    const sessionId = this.sessionManager.getActiveSessionId();
    if (!sessionId) return;
    await this.sessionManager.cancelTurn(sessionId);
  }

  // ── Config ──

  async setMode(modeId: string): Promise<void> {
    const sessionId = this.sessionManager.getActiveSessionId();
    if (!sessionId) return;
    await this.sessionManager.setMode(sessionId, modeId);
  }

  async setModel(modelId: string): Promise<void> {
    const sessionId = this.sessionManager.getActiveSessionId();
    if (!sessionId) return;
    await this.sessionManager.setModel(sessionId, modelId);
  }

  async setConfigOption(configId: string, value: string): Promise<void> {
    const sessionId = this.sessionManager.getActiveSessionId();
    if (!sessionId) return;
    await this.sessionManager.setConfigOption(sessionId, configId, value);
  }

  // ── Sessions ──

  async listSessions(agentName: string): Promise<import('@acp-mobile/shared').PersistedSessionEntry[]> {
    return this.sessionStore.list(agentName);
  }

  async loadSession(agentName: string, sessionId: string): Promise<SessionInfo> {
    return this.sessionManager.loadSession(agentName, sessionId);
  }

  async resumeSession(agentName: string, sessionId: string): Promise<SessionInfo> {
    return this.sessionManager.resumeSession(agentName, sessionId);
  }

  // ── Permission ──

  resolvePermission(response: { outcome: { outcome: string; optionId?: string } }): void {
    this.permissionHandler.resolvePermission(response as any);
  }

  // ── Getters ──

  getActiveSessionId(): string | null {
    return this.sessionManager.getActiveSessionId();
  }

  getActiveSession(): SessionInfo | undefined {
    return this.sessionManager.getActiveSession();
  }

  buildSessionState(): SessionState | null {
    const session = this.sessionManager.getActiveSession();
    if (!session) return null;
    return {
      sessionId: session.sessionId,
      agentName: session.agentName,
      agentDisplayName: session.agentDisplayName,
      modes: session.modes,
      models: session.models,
      configOptions: session.configOptions,
      availableCommands: session.availableCommands,
    };
  }

  setAutoApprove(mode: 'ask' | 'allowAll'): void {
    this.permissionHandler.setAutoApprove(mode);
  }

  dispose(): void {
    this.sessionManager.dispose();
    this.sessionUpdateHandler.dispose();
    this.permissionHandler.dispose();
  }
}
