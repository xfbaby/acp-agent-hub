import { useEffect, useRef, useCallback } from 'react';
import { useStore } from '../store';
import type { ClientMessage, ServerMessage } from '../types';

const RECONNECT_BASE_MS = 1000;
const RECONNECT_MAX_MS = 30000;

/**
 * React hook that manages the WebSocket connection to the relay server.
 * Auto-reconnects with exponential backoff on disconnect.
 */
export function useWebSocket() {
  const serverUrl = useStore((s) => s.serverUrl);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttempt = useRef(0);
  const intentionalClose = useRef(false);

  const send = useCallback((msg: ClientMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

  const connect = useCallback(() => {
    if (!serverUrl || intentionalClose.current) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const ws = new WebSocket(serverUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      reconnectAttempt.current = 0;
      useStore.getState().setWsConnected(true);
      // Request agent list and current state
      sendClientMessage('listAgents');
    };

    ws.onmessage = (event) => {
      try {
        const msg: ServerMessage = JSON.parse(event.data as string);
        handleServerMessage(msg);
      } catch {
        // Ignore malformed messages
      }
    };

    ws.onclose = () => {
      useStore.getState().setWsConnected(false);
      wsRef.current = null;
      if (!intentionalClose.current) {
        scheduleReconnect();
      }
    };

    ws.onerror = () => {
      ws.close();
    };
  }, [serverUrl]);

  const disconnect = useCallback(() => {
    intentionalClose.current = true;
    if (reconnectTimer.current) {
      clearTimeout(reconnectTimer.current);
      reconnectTimer.current = null;
    }
    sendClientMessage('disconnect');
    wsRef.current?.close();
    wsRef.current = null;
    useStore.getState().setWsConnected(false);
  }, []);

  const scheduleReconnect = () => {
    const delay = Math.min(
      RECONNECT_BASE_MS * Math.pow(2, reconnectAttempt.current),
      RECONNECT_MAX_MS,
    );
    reconnectAttempt.current++;
    reconnectTimer.current = setTimeout(() => {
      reconnectTimer.current = null;
      connect();
    }, delay);
  };

  function sendClientMessage(type: string, extra?: Record<string, unknown>) {
    send({ type, ...extra } as ClientMessage);
  }

  useEffect(() => {
    if (serverUrl) {
      intentionalClose.current = false;
      connect();
    }
    return () => {
      intentionalClose.current = true;
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, [serverUrl]);

  return { send, connect, disconnect };
}

// ── Server message dispatcher ──

function handleServerMessage(msg: ServerMessage): void {
  const store = useStore.getState();

  switch (msg.type) {
    case 'state':
      store.setSessionState(msg.activeSessionId, msg.session);
      break;

    case 'agents':
      store.setAgents(msg.agents);
      break;

    case 'sessions':
      store.setSessionList(msg.sessions);
      break;

    case 'sessionUpdate': {
      const u = msg.update;
      const updateType = u?.update?.sessionUpdate;

      if (updateType === 'agent_message_chunk' && u?.update?.content?.type === 'text') {
        store.appendAssistantText(u.update.content.text);
      } else if (updateType === 'agent_thought_chunk' && u?.update?.content?.type === 'text') {
        store.appendThoughtText(u.update.content.text);
      } else if (updateType === 'tool_call') {
        // Tool calls are captured in finalize; for now we track text only.
      }
      break;
    }

    case 'promptStart':
      store.setProcessing(true);
      store.resetStreamingState();
      break;

    case 'promptEnd':
      store.finalizeAssistantMessage();
      store.setProcessing(false);
      break;

    case 'error':
      store.addErrorMessage(msg.message);
      if (store.isProcessing) {
        store.finalizeAssistantMessage();
        store.setProcessing(false);
      }
      break;

    case 'permissionRequest':
      store.setPendingPermission({
        sessionId: msg.sessionId,
        title: msg.title,
        options: msg.options,
      });
      break;

    case 'modesUpdate':
      store.setModes(msg.modes);
      break;

    case 'modelsUpdate':
      store.setModels(msg.models);
      break;

    case 'configOptionsUpdate':
      store.setConfigOptions(msg.configOptions);
      break;

    case 'loadSessionStart':
      store.setLoadingSession(true);
      break;

    case 'loadSessionEnd':
      store.setLoadingSession(false);
      break;

    case 'sessionInfoUpdate':
      // Title updates handled via the state resync
      break;

    case 'clearChat':
      store.clearChat();
      break;

    case 'connected':
      // Already handled by wsConnected flag
      break;

    case 'disconnected':
      store.setSessionState(null, null);
      break;
  }
}
