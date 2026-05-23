export interface PersistedSessionEntry {
  agentName: string;
  cwd: string;
  sessionId: string;
  title?: string;
  firstPrompt?: string;
  createdAt: string;
  lastActiveAt: string;
}

const MAX_PROMPT_LEN = 120;
const DEFAULT_CAP_PER_AGENT = 50;

/**
 * In-memory session history store. The server layer persists this to SQLite.
 * Keeps the same API surface as the VS Code SessionHistoryStore so the
 * SessionManager integration is minimal.
 */
export class SessionStore {
  private entries: PersistedSessionEntry[] = [];
  private listeners: Array<() => void> = [];

  constructor(private readonly capPerAgent: number = DEFAULT_CAP_PER_AGENT) {}

  /** Register a change listener (replaces vscode.EventEmitter). */
  onChange(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  /** Hydrate the store from serialized data (called by the server on startup). */
  hydrate(entries: PersistedSessionEntry[]): void {
    this.entries = entries;
  }

  /** Return all entries (for serialization to SQLite). */
  dump(): PersistedSessionEntry[] {
    return [...this.entries];
  }

  list(agentName: string, cwd?: string): PersistedSessionEntry[] {
    return this.entries
      .filter(e => e.agentName === agentName && (!cwd || e.cwd === cwd))
      .sort((a, b) => (b.lastActiveAt || '').localeCompare(a.lastActiveAt || ''));
  }

  get(agentName: string, sessionId: string): PersistedSessionEntry | undefined {
    return this.entries.find(e => e.agentName === agentName && e.sessionId === sessionId);
  }

  upsertNew(agentName: string, cwd: string, sessionId: string): void {
    const existing = this.get(agentName, sessionId);
    if (existing) {
      existing.lastActiveAt = new Date().toISOString();
      this.notify();
      return;
    }
    const now = new Date().toISOString();
    this.entries.push({ agentName, cwd, sessionId, createdAt: now, lastActiveAt: now });
    this.enforceCap(agentName);
    this.notify();
  }

  setTitle(agentName: string, sessionId: string, title: string | null | undefined): void {
    const entry = this.get(agentName, sessionId);
    if (!entry) return;
    if (title === null) {
      delete entry.title;
    } else if (typeof title === 'string') {
      entry.title = title;
    }
    this.notify();
  }

  setFirstPromptIfMissing(agentName: string, sessionId: string, prompt: string): void {
    const entry = this.get(agentName, sessionId);
    if (!entry || entry.firstPrompt) return;
    entry.firstPrompt = prompt.slice(0, MAX_PROMPT_LEN);
    this.notify();
  }

  touch(agentName: string, sessionId: string): void {
    const entry = this.get(agentName, sessionId);
    if (!entry) return;
    entry.lastActiveAt = new Date().toISOString();
    this.notify();
  }

  forget(agentName: string, sessionId: string): boolean {
    const before = this.entries.length;
    this.entries = this.entries.filter(
      e => !(e.agentName === agentName && e.sessionId === sessionId),
    );
    if (this.entries.length !== before) {
      this.notify();
      return true;
    }
    return false;
  }

  forgetAgent(agentName: string): number {
    const before = this.entries.length;
    this.entries = this.entries.filter(e => e.agentName !== agentName);
    const removed = before - this.entries.length;
    if (removed > 0) this.notify();
    return removed;
  }

  reconcileFromAgent(agentName: string, knownSessionIds: Set<string>): void {
    let changed = false;
    this.entries = this.entries.filter(e => {
      if (e.agentName !== agentName) return true;
      if (knownSessionIds.has(e.sessionId)) return true;
      changed = true;
      return false;
    });
    if (changed) this.notify();
  }

  private enforceCap(agentName: string): void {
    const forAgent = this.list(agentName);
    if (forAgent.length <= this.capPerAgent) return;
    const surplus = forAgent.slice(this.capPerAgent);
    const stale = new Set(surplus.map(e => e.sessionId));
    this.entries = this.entries.filter(
      e => !(e.agentName === agentName && stale.has(e.sessionId)),
    );
  }

  private notify(): void {
    for (const listener of this.listeners) {
      try { listener(); } catch { /* swallow */ }
    }
  }

  dispose(): void {
    this.listeners = [];
    this.entries = [];
  }
}
