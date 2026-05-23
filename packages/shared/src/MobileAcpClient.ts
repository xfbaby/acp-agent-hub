import type {
  Client,
  Agent,
  RequestPermissionRequest,
  RequestPermissionResponse,
  SessionNotification,
} from '@agentclientprotocol/sdk';
import { MobilePermissionHandler } from './MobilePermissionHandler';
import { SessionUpdateHandler } from './SessionUpdateHandler';

/**
 * ACP Client implementation for the mobile relay server.
 *
 * Only implements `requestPermission` and `sessionUpdate` — file system and
 * terminal capabilities are dropped since the mobile app is chat-only.
 *
 * Passed as a factory to ClientSideConnection:
 *   new ClientSideConnection((agent) => new MobileAcpClient(...), stream)
 */
export class MobileAcpClient implements Client {
  private agent: Agent | null = null;

  constructor(
    private readonly permissionHandler: MobilePermissionHandler,
    private readonly sessionUpdateHandler: SessionUpdateHandler,
  ) {}

  setAgent(agent: Agent): void {
    this.agent = agent;
  }

  getAgent(): Agent | null {
    return this.agent;
  }

  // --- Required methods ---

  async requestPermission(
    params: RequestPermissionRequest,
  ): Promise<RequestPermissionResponse> {
    return this.permissionHandler.requestPermission(params);
  }

  async sessionUpdate(params: SessionNotification): Promise<void> {
    this.sessionUpdateHandler.handleUpdate(params);
  }
}
