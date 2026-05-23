import type { SessionNotification } from '@agentclientprotocol/sdk';

export type SessionUpdateListener = (update: SessionNotification) => void;

/**
 * Routes session/update notifications to registered listeners.
 */
export class SessionUpdateHandler {
  private listeners: Set<SessionUpdateListener> = new Set();

  addListener(listener: SessionUpdateListener): void {
    this.listeners.add(listener);
  }

  removeListener(listener: SessionUpdateListener): void {
    this.listeners.delete(listener);
  }

  handleUpdate(update: SessionNotification): void {
    for (const listener of this.listeners) {
      try {
        listener(update);
      } catch (e) {
        // Swallow listener errors so one bad listener doesn't break others.
      }
    }
  }

  dispose(): void {
    this.listeners.clear();
  }
}
