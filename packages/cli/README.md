# ACP Client CLI

Connect to any ACP-compatible AI coding agent from your terminal.

## Installation

```bash
cd packages/cli
npm install
npm run build
npm link    # makes `acp` available on PATH
```

## Usage

### Interactive REPL (default)

```bash
acp
# or auto-connect to an agent on startup:
acp repl "Claude Code"
```

REPL slash commands:

| Command | Description |
|---|---|
| `/help` | Show available commands |
| `/agents` | List configured agents |
| `/connect <name>` | Connect to an agent |
| `/disconnect` | Disconnect current agent |
| `/new` | New conversation |
| `/mode [id]` | View/list or set agent mode |
| `/model [id]` | View/list or set agent model |
| `/info` | Show current session info |
| `/exit` | Exit |

### One-shot chat

```bash
acp chat "Claude Code" "Explain how ACP works"
```

### Manage agents

```bash
acp agent list
```

### Manage sessions

```bash
acp session list "Claude Code"
acp session show "Claude Code" <session-id>
```

### Configuration

Configuration is stored in `~/.config/acp/config.json`.

```bash
# List all config
acp config list

# Set default agent
acp config set defaultAgent "Claude Code"

# Add an agent
acp config set agents.MyAgent.command "npx"
acp config set agents.MyAgent.args '["my-agent-acp"]'
```

## Architecture

```
acp [command] [options]
  │
  ├── acp repl              # Interactive REPL (default)
  ├── acp chat <agent> <msg> # One-shot message
  ├── acp agent list         # List agents
  ├── acp session list/show  # Session management
  └── acp config get/set/list # Configuration management
```

The CLI reuses `packages/shared` for all ACP protocol logic, agent lifecycle, and session management — the same core library used by the VS Code extension and mobile app.
