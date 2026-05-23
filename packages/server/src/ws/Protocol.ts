/**
 * WebSocket message protocol — mirrors the existing VS Code extension's
 * postMessage structure for minimal translation overhead.
 */

// ── Client → Server ──

export type ClientMessage =
  | { type: 'connect'; agentName: string }
  | { type: 'disconnect' }
  | { type: 'sendPrompt'; text: string }
  | { type: 'cancelTurn' }
  | { type: 'setMode'; modeId: string }
  | { type: 'setModel'; modelId: string }
  | { type: 'setConfigOption'; configId: string; value: string }
  | { type: 'newConversation' }
  | { type: 'permissionResponse'; sessionId: string; optionId: string }
  | { type: 'permissionCancel'; sessionId: string }
  | { type: 'listAgents' }
  | { type: 'listSessions'; agentName: string }
  | { type: 'loadSession'; agentName: string; sessionId: string }
  | { type: 'resumeSession'; agentName: string; sessionId: string };

// ── Server → Client ──

export interface AgentInfo {
  name: string;
  displayName: string;
}

export interface SessionSummary {
  sessionId: string;
  title?: string;
  firstPrompt?: string;
  createdAt: string;
  lastActiveAt: string;
}

export interface SessionState {
  sessionId: string;
  agentName: string;
  agentDisplayName: string;
  modes: unknown;
  models: unknown;
  configOptions: unknown;
  availableCommands: unknown;
}

export interface PermissionOption {
  optionId: string;
  name: string;
  kind: string;
}

export type ServerMessage =
  | { type: 'state'; activeSessionId: string | null; session: SessionState | null }
  | { type: 'agents'; agents: AgentInfo[] }
  | { type: 'sessions'; sessions: SessionSummary[] }
  | { type: 'sessionUpdate'; update: unknown; sessionId: string }
  | { type: 'promptStart' }
  | { type: 'promptEnd'; stopReason: string; usage?: unknown }
  | { type: 'error'; message: string }
  | { type: 'permissionRequest'; sessionId: string; options: PermissionOption[]; title: string }
  | { type: 'modesUpdate'; modes: unknown }
  | { type: 'modelsUpdate'; models: unknown }
  | { type: 'configOptionsUpdate'; configOptions: unknown }
  | { type: 'loadSessionStart' }
  | { type: 'loadSessionEnd'; ok: boolean }
  | { type: 'sessionInfoUpdate'; title: string | null }
  | { type: 'clearChat' }
  | { type: 'connected'; agentName: string }
  | { type: 'disconnected' };
