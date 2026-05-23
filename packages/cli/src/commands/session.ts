import type { SessionManager } from '@acp-mobile/shared';

export async function sessionList(manager: SessionManager, agentName: string): Promise<void> {
  try {
    const result = await manager.listSessions(agentName);
    const sessions = result.sessions;

    if (sessions.length === 0) {
      console.log(`No sessions found for agent "${agentName}".`);
      return;
    }

    console.log(`Sessions for ${agentName}:`);
    for (const s of sessions) {
      const title = (s as any).title || '(untitled)';
      const id = s.sessionId.slice(0, 12) + '...';
      console.log(`  ${id}  ${title}`);
    }

    if (result.nextCursor) {
      console.log(`\nMore sessions available (cursor: ${result.nextCursor})`);
      console.log('Use: acp session list --cursor <cursor>');
    }
  } catch (e: any) {
    console.error(`Failed to list sessions: ${e.message}`);
  }
}

export async function sessionShow(
  manager: SessionManager,
  agentName: string,
  sessionId: string,
): Promise<void> {
  try {
    const session = await manager.loadSession(agentName, sessionId);
    console.log(`Session: ${session.sessionId}`);
    console.log(`Agent:   ${session.agentName}`);
    console.log(`CWD:     ${session.cwd}`);
    console.log(`Created: ${session.createdAt}`);
    if (session.title) console.log(`Title:   ${session.title}`);
    if (session.modes) {
      console.log(`Mode:    ${session.modes.currentModeId || '(default)'}`);
    }
    if (session.models) {
      console.log(`Model:   ${session.models.currentModelId || '(default)'}`);
    }
  } catch (e: any) {
    console.error(`Failed to load session: ${e.message}`);
  }
}
