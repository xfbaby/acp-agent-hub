import { ClientSideConnection, ndJsonStream, PROTOCOL_VERSION } from '@agentclientprotocol/sdk';
import type { Agent, InitializeResponse, Client } from '@agentclientprotocol/sdk';
import type { ChildProcess } from 'node:child_process';
import { Readable, Writable } from 'node:stream';
import { log, logError } from './Logger';

export interface ClientCapabilities {
  fs?: {
    readTextFile: boolean;
    writeTextFile: boolean;
  };
  terminal?: boolean;
}

export interface ConnectionInfo {
  connection: ClientSideConnection;
  client: Client;
  initResponse: InitializeResponse;
}

/**
 * Manages ACP connections to agent processes.
 */
export class ConnectionManager {
  private connections: Map<string, ConnectionInfo> = new Map();

  constructor(
    private readonly clientFactory: (agent: Agent) => Client,
    private readonly clientInfo: { name: string; version: string },
    private readonly clientCapabilities: ClientCapabilities = {},
  ) {}

  async connect(agentId: string, process: ChildProcess): Promise<ConnectionInfo> {
    if (!process.stdout || !process.stdin) {
      throw new Error('Agent process missing stdio streams');
    }

    const readable = Readable.toWeb(process.stdout) as ReadableStream<Uint8Array>;
    const writable = Writable.toWeb(process.stdin) as WritableStream<Uint8Array>;
    const stream = ndJsonStream(writable, readable);
    const tappedStream = this.tapStream(stream);

    // Wrap the factory so we can intercept traffic logging
    const connection = new ClientSideConnection(
      (agent: Agent) => this.clientFactory(agent),
      tappedStream,
    );

    const initResponse = await connection.initialize({
      protocolVersion: PROTOCOL_VERSION,
      clientInfo: this.clientInfo,
      clientCapabilities: this.clientCapabilities,
    });

    // The client is created by the factory during initialization.
    // We retrieve it by reaching into the connection — the factory is called
    // synchronously during initialize(), so client is now set.
    const client = (connection as any)._client as Client;
    const info: ConnectionInfo = { connection, client, initResponse };
    this.connections.set(agentId, info);

    return info;
  }

  getConnection(agentId: string): ConnectionInfo | undefined {
    return this.connections.get(agentId);
  }

  removeConnection(agentId: string): void {
    this.connections.delete(agentId);
  }

  dispose(): void {
    this.connections.clear();
  }

  private tapStream(stream: { readable: ReadableStream<unknown>; writable: WritableStream<unknown> }) {
    const sendTap = new TransformStream({
      transform(chunk: unknown, controller: TransformStreamDefaultController) {
        log('ACP >>> ' + JSON.stringify(chunk).slice(0, 500));
        controller.enqueue(chunk);
      },
    });

    const recvTap = new TransformStream({
      transform(chunk: unknown, controller: TransformStreamDefaultController) {
        log('ACP <<< ' + JSON.stringify(chunk).slice(0, 500));
        controller.enqueue(chunk);
      },
    });

    void sendTap.readable.pipeTo(stream.writable).catch(e => logError('Traffic tap send pipe error', e));
    void stream.readable.pipeTo(recvTap.writable).catch(e => logError('Traffic tap recv pipe error', e));

    return {
      writable: sendTap.writable,
      readable: recvTap.readable,
    };
  }
}
