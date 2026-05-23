import { EventEmitter } from 'node:events';
import type { RequestPermissionRequest, RequestPermissionResponse } from '@agentclientprotocol/sdk';

export interface PermissionRequestEvent {
  sessionId: string;
  options: RequestPermissionRequest['options'];
  title: string;
}

export declare interface MobilePermissionHandler {
  on(event: 'permission-request', listener: (evt: PermissionRequestEvent) => void): this;
  on(event: 'permission-resolved', listener: (response: RequestPermissionResponse) => void): this;
  emit(event: 'permission-request', evt: PermissionRequestEvent): boolean;
  emit(event: 'permission-resolved', response: RequestPermissionResponse): boolean;
}

/**
 * Handles ACP permission requests by emitting events for the server to
 * forward to the mobile client. Replaces the VS Code QuickPick with a
 * Promise-based event bridge.
 */
export class MobilePermissionHandler extends EventEmitter {
  private autoApprove: 'ask' | 'allowAll' = 'ask';

  setAutoApprove(mode: 'ask' | 'allowAll'): void {
    this.autoApprove = mode;
  }

  async requestPermission(params: RequestPermissionRequest): Promise<RequestPermissionResponse> {
    const title = params.toolCall?.title || 'Permission Request';

    if (this.autoApprove === 'allowAll') {
      const allowOption = params.options.find(
        o => o.kind === 'allow_once' || o.kind === 'allow_always',
      );
      if (allowOption) {
        return {
          outcome: { outcome: 'selected', optionId: allowOption.optionId },
        };
      }
    }

    // Emit event — the server's WebSocket handler catches this and forwards
    // to the mobile client, then resolves the returned promise.
    return new Promise<RequestPermissionResponse>((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.removeListener('permission-resolved', onResolved);
        resolve({ outcome: { outcome: 'cancelled' } });
      }, 120_000);

      const onResolved = (response: RequestPermissionResponse) => {
        clearTimeout(timeout);
        resolve(response);
      };

      this.once('permission-resolved', onResolved);

      this.emit('permission-request', {
        sessionId: '',
        options: params.options,
        title,
      });
    });
  }

  /**
   * Called by the server when the mobile client sends a permission response.
   */
  resolvePermission(response: RequestPermissionResponse): void {
    this.emit('permission-resolved', response);
  }

  dispose(): void {
    this.removeAllListeners();
  }
}
