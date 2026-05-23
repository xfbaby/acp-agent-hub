/** Message protocol shared with the server (mirrors server's Protocol.ts). */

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
  modes: any;
  models: any;
  configOptions: any;
  availableCommands: any;
}

export interface PermissionOption {
  optionId: string;
  name: string;
  kind: string;
}

export interface PermissionRequest {
  sessionId: string;
  options: PermissionOption[];
  title: string;
}

// ── Chat history items ──

export type ChatHistoryItem =
  | { type: 'user'; text: string; id: string }
  | { type: 'assistant'; text: string; id: string; thoughts?: string; toolCalls?: unknown[] }
  | { type: 'error'; message: string; id: string };

// ── Client → Server messages ──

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

// ── Server → Client messages ──

export type ServerMessage =
  | { type: 'state'; activeSessionId: string | null; session: SessionState | null }
  | { type: 'agents'; agents: AgentInfo[] }
  | { type: 'sessions'; sessions: SessionSummary[] }
  | { type: 'sessionUpdate'; update: any; sessionId: string }
  | { type: 'promptStart' }
  | { type: 'promptEnd'; stopReason: string; usage?: any }
  | { type: 'error'; message: string }
  | { type: 'permissionRequest'; sessionId: string; options: PermissionOption[]; title: string }
  | { type: 'modesUpdate'; modes: any }
  | { type: 'modelsUpdate'; models: any }
  | { type: 'configOptionsUpdate'; configOptions: any }
  | { type: 'loadSessionStart' }
  | { type: 'loadSessionEnd'; ok: boolean }
  | { type: 'sessionInfoUpdate'; title: string | null }
  | { type: 'clearChat' }
  | { type: 'connected'; agentName: string }
  | { type: 'disconnected' };
