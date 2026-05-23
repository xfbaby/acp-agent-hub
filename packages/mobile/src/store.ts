import { create } from 'zustand';
import type {
  AgentInfo, SessionState, SessionSummary, ChatHistoryItem,
  PermissionRequest, PermissionOption,
} from './types';

let messageId = 0;
function nextId(): string { return `msg_${++messageId}`; }

export interface AppState {
  // Connection
  serverUrl: string;
  setServerUrl: (url: string) => void;
  wsConnected: boolean;
  setWsConnected: (c: boolean) => void;

  // Session
  activeSessionId: string | null;
  session: SessionState | null;
  setSessionState: (id: string | null, session: SessionState | null) => void;

  // Agents
  agents: AgentInfo[];
  setAgents: (a: AgentInfo[]) => void;

  // Sessions list
  sessionList: SessionSummary[];
  setSessionList: (s: SessionSummary[]) => void;

  // Config options
  configOptions: any;
  setConfigOptions: (o: any) => void;
  modes: any;
  setModes: (m: any) => void;
  models: any;
  setModels: (m: any) => void;

  // Chat
  chatHistory: ChatHistoryItem[];
  clearChat: () => void;
  isProcessing: boolean;
  setProcessing: (p: boolean) => void;
  currentAssistantText: string;
  appendAssistantText: (text: string) => void;
  currentThoughtText: string;
  appendThoughtText: (text: string) => void;
  finalizeAssistantMessage: () => void;
  addErrorMessage: (msg: string) => void;
  addUserMessage: (text: string) => void;

  // Session loading
  isLoadingSession: boolean;
  setLoadingSession: (l: boolean) => void;

  // Permission
  pendingPermission: PermissionRequest | null;
  setPendingPermission: (p: PermissionRequest | null) => void;

  // Rewind streaming state (used after loadSession replays history)
  resetStreamingState: () => void;
}

export const useStore = create<AppState>((set, get) => ({
  // Connection
  serverUrl: '',
  setServerUrl: (url) => set({ serverUrl: url }),
  wsConnected: false,
  setWsConnected: (c) => set({ wsConnected: c }),

  // Session
  activeSessionId: null,
  session: null,
  setSessionState: (id, session) => set({ activeSessionId: id, session }),

  // Agents
  agents: [],
  setAgents: (a) => set({ agents: a }),

  // Sessions
  sessionList: [],
  setSessionList: (s) => set({ sessionList: s }),

  // Config
  configOptions: null,
  setConfigOptions: (o) => set({ configOptions: o }),
  modes: null,
  setModes: (m) => set({ modes: m }),
  models: null,
  setModels: (m) => set({ models: m }),

  // Chat
  chatHistory: [],
  clearChat: () => set({ chatHistory: [] }),
  isProcessing: false,
  setProcessing: (p) => set({ isProcessing: p }),
  currentAssistantText: '',
  appendAssistantText: (text) =>
    set((s) => ({ currentAssistantText: s.currentAssistantText + text })),
  currentThoughtText: '',
  appendThoughtText: (text) =>
    set((s) => ({ currentThoughtText: s.currentThoughtText + text })),
  finalizeAssistantMessage: () => {
    const { currentAssistantText, currentThoughtText, chatHistory } = get();
    if (!currentAssistantText && !currentThoughtText) return;
    set({
      chatHistory: [...chatHistory, {
        type: 'assistant',
        text: currentAssistantText,
        thoughts: currentThoughtText || undefined,
        id: nextId(),
      }],
      currentAssistantText: '',
      currentThoughtText: '',
    });
  },
  addErrorMessage: (msg) =>
    set((s) => ({
      chatHistory: [...s.chatHistory, { type: 'error', message: msg, id: nextId() }],
    })),
  addUserMessage: (text) =>
    set((s) => ({
      chatHistory: [...s.chatHistory, { type: 'user', text, id: nextId() }],
    })),

  // Session loading
  isLoadingSession: false,
  setLoadingSession: (l) => set({ isLoadingSession: l }),

  // Permission
  pendingPermission: null,
  setPendingPermission: (p) => set({ pendingPermission: p }),

  resetStreamingState: () => set({
    currentAssistantText: '',
    currentThoughtText: '',
  }),
}));
