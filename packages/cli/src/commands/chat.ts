import type { SessionManager, SessionUpdateListener } from '@acp-mobile/shared';
import { formatAcpError } from '@acp-mobile/shared';
import type { ContentBlock } from '@agentclientprotocol/sdk';
import { startSpinner } from '../ui/spinner';
import { renderAssistantMessage, renderUserMessage } from '../ui/renderer';
import { gray } from '../ui/colors';

export async function chatOnce(
  manager: SessionManager,
  agentName: string,
  message: string,
): Promise<void> {
  let session = manager.getActiveSession();
  if (!session || session.agentName !== agentName) {
    const spinnerCtrl = await startSpinner(`Connecting to ${agentName}...`);
    try {
      session = await manager.connectToAgent(agentName);
      spinnerCtrl.stop(`Connected to ${agentName}`);
    } catch (e: unknown) {
      spinnerCtrl.stop(`Failed to connect: ${formatAcpError(e)}`);
      process.exit(1);
    }
  }

  // Collect response blocks from session/update notifications
  const responseBlocks: ContentBlock[] = [];
  const updateListener: SessionUpdateListener = (notification) => {
    if (notification.update?.sessionUpdate === 'agent_message_chunk') {
      const chunk = notification.update as any;
      if (chunk.content) {
        responseBlocks.push(chunk.content);
      }
    }
  };

  const sessionUpdateHandler = (manager as any).sessionUpdateHandler;
  if (sessionUpdateHandler?.addListener) {
    sessionUpdateHandler.addListener(updateListener);
  }

  const spinner = await startSpinner('Waiting for response...');
  try {
    renderUserMessage(message, (out) => console.log(out));
    const response = await manager.sendPrompt(session.sessionId, message);
    spinner.stop('');

    // Render collected content blocks
    if (responseBlocks.length > 0) {
      renderAssistantMessage(responseBlocks, (line) => console.log(line));
    }

    // Show stop reason if no content was collected
    if (responseBlocks.length === 0) {
      console.log(gray(`[Done: ${response.stopReason}]`));
    } else {
      console.log(gray(`[${response.stopReason}]`));
    }
  } catch (e: unknown) {
    spinner.stop(`Error: ${formatAcpError(e)}`);
  } finally {
    if (sessionUpdateHandler?.removeListener) {
      sessionUpdateHandler.removeListener(updateListener);
    }
  }
}
