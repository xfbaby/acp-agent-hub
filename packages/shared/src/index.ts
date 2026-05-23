// ACP Core
export { AgentManager } from './AgentManager';
export type { AgentInstance, AgentStderrEvent, AgentErrorEvent, AgentClosedEvent } from './AgentManager';
export { ConnectionManager } from './ConnectionManager';
export type { ConnectionInfo, ClientCapabilities } from './ConnectionManager';
export { SessionManager } from './SessionManager';
export type { SessionInfo, SessionManagerCallbacks, AgentCapabilitySummary, AgentConnectionError } from './SessionManager';

// Client implementation
export { MobileAcpClient } from './MobileAcpClient';

// Handlers
export { SessionUpdateHandler } from './SessionUpdateHandler';
export type { SessionUpdateListener } from './SessionUpdateHandler';
export { MobilePermissionHandler } from './MobilePermissionHandler';
export type { PermissionRequestEvent } from './MobilePermissionHandler';

// Session store
export { SessionStore } from './SessionStore';
export type { PersistedSessionEntry } from './SessionStore';

// Config
export { getAgentConfigs, getAgentNames, getAgentConfig, setAgentConfigs } from './AgentConfig';
export type { AgentConfigEntry } from './AgentConfig';

// Logging
export { log, logError, logWarn, getLogger, setLogger } from './Logger';
export type { Logger } from './Logger';
export { formatAcpError } from './acpErrors';
export { resolveClaudeCodeExecutable, usesClaudeAgentAcp } from './resolveClaudeExecutable';

// Stream utils
export { childProcessToWebStreams } from './StreamAdapter';
export type { AcpStream } from './StreamAdapter';
