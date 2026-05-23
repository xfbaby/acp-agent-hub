import Database from 'better-sqlite3';
import { resolve } from 'node:path';
import type { PersistedSessionEntry } from '@acp-mobile/shared';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent_name TEXT NOT NULL,
  cwd TEXT NOT NULL,
  session_id TEXT NOT NULL,
  title TEXT,
  first_prompt TEXT,
  created_at TEXT NOT NULL,
  last_active_at TEXT NOT NULL,
  UNIQUE(agent_name, session_id)
);

CREATE INDEX IF NOT EXISTS idx_sessions_agent ON sessions(agent_name);
CREATE INDEX IF NOT EXISTS idx_sessions_last_active ON sessions(last_active_at DESC);
`;

export class SessionDatabase {
  private db: Database.Database;
  private hydrateStmt: Database.Statement;
  private upsertStmt: Database.Statement;
  private touchStmt: Database.Statement;
  private setTitleStmt: Database.Statement;
  private setFirstPromptStmt: Database.Statement;
  private forgetStmt: Database.Statement;
  private forgetAgentStmt: Database.Statement;
  private listByAgentStmt: Database.Statement;
  private dumpStmt: Database.Statement;

  constructor(dbPath?: string) {
    const path = dbPath || resolve(process.cwd(), 'data', 'acp-sessions.db');

    // Ensure parent directory exists
    const { mkdirSync } = require('node:fs');
    const dir = resolve(path, '..');
    mkdirSync(dir, { recursive: true });

    this.db = new Database(path);
    this.db.pragma('journal_mode = WAL');
    this.db.exec(SCHEMA);

    this.hydrateStmt = this.db.prepare(
      'INSERT OR IGNORE INTO sessions (agent_name, cwd, session_id, title, first_prompt, created_at, last_active_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    );
    this.upsertStmt = this.db.prepare(
      `INSERT INTO sessions (agent_name, cwd, session_id, created_at, last_active_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(agent_name, session_id) DO UPDATE SET last_active_at = excluded.last_active_at`,
    );
    this.touchStmt = this.db.prepare(
      'UPDATE sessions SET last_active_at = ? WHERE agent_name = ? AND session_id = ?',
    );
    this.setTitleStmt = this.db.prepare(
      'UPDATE sessions SET title = ? WHERE agent_name = ? AND session_id = ?',
    );
    this.setFirstPromptStmt = this.db.prepare(
      'UPDATE sessions SET first_prompt = ? WHERE agent_name = ? AND session_id = ? AND first_prompt IS NULL',
    );
    this.forgetStmt = this.db.prepare(
      'DELETE FROM sessions WHERE agent_name = ? AND session_id = ?',
    );
    this.forgetAgentStmt = this.db.prepare(
      'DELETE FROM sessions WHERE agent_name = ?',
    );
    this.listByAgentStmt = this.db.prepare(
      'SELECT * FROM sessions WHERE agent_name = ? ORDER BY last_active_at DESC',
    );
    this.dumpStmt = this.db.prepare('SELECT * FROM sessions ORDER BY last_active_at DESC');
  }

  /** Hydrate the in-memory SessionStore from SQLite on server startup. */
  getAll(): PersistedSessionEntry[] {
    const rows = this.dumpStmt.all() as any[];
    return rows.map(r => ({
      agentName: r.agent_name,
      cwd: r.cwd,
      sessionId: r.session_id,
      title: r.title || undefined,
      firstPrompt: r.first_prompt || undefined,
      createdAt: r.created_at,
      lastActiveAt: r.last_active_at,
    }));
  }

  upsert(entry: PersistedSessionEntry): void {
    this.upsertStmt.run(entry.agentName, entry.cwd, entry.sessionId, entry.createdAt, entry.lastActiveAt);
  }

  touch(agentName: string, sessionId: string): void {
    this.touchStmt.run(new Date().toISOString(), agentName, sessionId);
  }

  setTitle(agentName: string, sessionId: string, title: string | null | undefined): void {
    this.setTitleStmt.run(title ?? null, agentName, sessionId);
  }

  setFirstPrompt(agentName: string, sessionId: string, prompt: string): void {
    this.setFirstPromptStmt.run(prompt.slice(0, 120), agentName, sessionId);
  }

  forget(agentName: string, sessionId: string): void {
    this.forgetStmt.run(agentName, sessionId);
  }

  forgetAgent(agentName: string): void {
    this.forgetAgentStmt.run(agentName);
  }

  listByAgent(agentName: string): PersistedSessionEntry[] {
    const rows = this.listByAgentStmt.all(agentName) as any[];
    return rows.map(r => ({
      agentName: r.agent_name,
      cwd: r.cwd,
      sessionId: r.session_id,
      title: r.title || undefined,
      firstPrompt: r.first_prompt || undefined,
      createdAt: r.created_at,
      lastActiveAt: r.last_active_at,
    }));
  }

  close(): void {
    this.db.close();
  }
}
