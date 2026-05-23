import { createServer } from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { loadConfig } from './config/ServerConfig';
import { SessionDatabase } from './persistence/Database';
import { RelaySessionManager } from './relay/RelaySessionManager';
import { WsHandler } from './ws/WsHandler';
import { setAgentConfigs, setLogger } from '@acp-mobile/shared';
import { createPinoLogger } from './utils/Logger';

const config = loadConfig();

// Initialize logging
const logger = createPinoLogger();
setLogger(logger);

// Initialize agent configs
setAgentConfigs(config.agents);

// Initialize database
const db = new SessionDatabase();

// Initialize the relay session manager (shared across WebSocket connections)
const relay = new RelaySessionManager(db);
relay.setAutoApprove(config.autoApprovePermissions);

// Create HTTP server with health check
const httpServer = createServer((_req, res) => {
  if (_req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'ok',
      activeSession: relay.getActiveSessionId(),
      connectedAgents: relay.getActiveSession()?.agentName ?? null,
    }));
    return;
  }
  res.writeHead(404);
  res.end();
});

// Create WebSocket server
const wss = new WebSocketServer({ server: httpServer });

wss.on('connection', (ws: WebSocket) => {
  logger.info('Mobile client connected');
  const handler = new WsHandler(ws, relay);

  // Send current state on connect (if there's an existing session from a
  // previous connection — e.g. reconnection scenario)
  const state = relay.buildSessionState();
  if (state) {
    ws.send(JSON.stringify({
      type: 'state',
      activeSessionId: relay.getActiveSessionId(),
      session: state,
    }));
  }

  ws.on('close', () => {
    logger.info('Mobile client disconnected');
  });
});

httpServer.listen(config.port, config.host, () => {
  logger.info(`ACP Mobile Server listening on ${config.host}:${config.port}`);
  logger.info(`Configured agents: ${Object.keys(config.agents).join(', ')}`);
});

// Graceful shutdown
function shutdown() {
  logger.info('Shutting down...');
  wss.close(() => {
    relay.dispose();
    db.close();
    process.exit(0);
  });
  // Force exit after 5s
  setTimeout(() => process.exit(1), 5000);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
