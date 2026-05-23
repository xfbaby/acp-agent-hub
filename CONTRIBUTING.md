# Contributing to ACP Client

Thanks for your interest in contributing! This is a multi-platform open-source project, and we welcome contributions of all kinds — bug reports, feature requests, documentation, and code changes.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [Development Workflow](#development-workflow)
- [Coding Standards](#coding-standards)
- [Pull Request Process](#pull-request-process)
- [Issue Reporting](#issue-reporting)

## Code of Conduct

This project follows the [Contributor Covenant](https://www.contributor-covenant.org/) code of conduct. Please be respectful and constructive in all interactions.

## Getting Started

1. Fork the repository
2. Clone your fork:
   ```bash
   git clone https://github.com/xfbaby/acp-agent-hub.git
   cd acp-agent-hub
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Build:
   ```bash
   npm run compile
   ```

## Project Structure

This is a **monorepo** with four packages:

| Path | Package | Description |
|------|---------|-------------|
| `packages/vscode/src/` | (VS Code extension) | Main extension entry, UI, handlers |
| `packages/shared/` | `@acp-mobile/shared` | Core ACP types, managers, mobile client |
| `packages/cli/` | `@acp-mobile/cli` | Terminal CLI (Commander.js + REPL) |
| `packages/server/` | `@acp-mobile/server` | WebSocket relay server |
| `packages/mobile/` | (React Native) | Mobile app |

Each package has its own `package.json` and `tsconfig.json`. Shared code lives in `packages/shared/` and is consumed by the other packages.

## Development Workflow

### VS Code Extension

```bash
npm run watch    # webpack watch mode
# Press F5 in VS Code to launch Extension Development Host
```

### CLI

```bash
cd packages/cli
npm run build
node bin/acp.js repl
```

### Server

```bash
cd packages/server
npm run dev     # ts-node with watch
```

### Testing

```bash
npm run lint          # ESLint (zero-warning policy)
npm run pretest       # Compile tests + lint
npm test              # Run VS Code extension tests
```

## Coding Standards

- **Language**: TypeScript (strict mode)
- **Linter**: ESLint with `@typescript-eslint` — zero warnings allowed
- **Formatting**: ESLint handles style; no Prettier dependency
- **Imports**: Use ES module syntax; group: external → internal → relative
- **Naming**: camelCase for functions/variables, PascalCase for classes/types, kebab-case for files
- **Error handling**: Use typed errors; log via the Logger utility, not `console.log`
- **Async**: Prefer `async/await` over raw promises

### Architecture Guidelines

- **Core logic goes in `packages/shared/`**, not in the extension source
- **Platform adapters** (file system, terminal, permissions) are injected per-platform
- **VS Code extension** should only contain VS Code-specific UI and integrations
- **ACP protocol logic** uses the `@agentclientprotocol/sdk` package

## Pull Request Process

1. Create a feature branch from `main`
2. Make your changes with clear commit messages
3. Ensure linting and tests pass:
   ```bash
   npm run lint
   npm test
   ```
4. Push to your fork and open a pull request
5. In the PR description, explain:
   - What the change does
   - Why it's needed
   - How it was tested
   - Screenshots for UI changes
6. A maintainer will review and provide feedback

### PR Checklist

- [ ] Code follows existing style and conventions
- [ ] ESLint passes with zero warnings
- [ ] Tests pass
- [ ] New features include tests where applicable
- [ ] Documentation updated (README, JSDoc, etc.)
- [ ] Changes are backward-compatible where possible

## Issue Reporting

### Bug Reports

Include:

- A clear, descriptive title
- Steps to reproduce (minimal reproducible example preferred)
- Expected vs actual behavior
- Environment: OS, VS Code version, Node version, agent name
- Screenshots or logs if relevant

### Feature Requests

Include:

- What the feature does and why it's useful
- Which platform(s) it applies to (VS Code, CLI, Mobile, Server)
- Any relevant protocol specifications or references

## Adding Support for a New Agent

1. Add the agent configuration in `package.json` under `contributes.configuration.properties.acp.agents.default`
2. Update the agent table in `README.md`
3. Test the agent connection end-to-end

## Adding a New Platform

1. Create a new package in `packages/`
2. Implement platform-specific adapters for:
   - File system operations
   - Terminal/command execution
   - Permission handling
   - Session persistence
3. Wire up the core managers from `@acp-mobile/shared`
4. Add CI workflow entries
5. Document in README

## Questions?

Open a [Discussion](https://github.com/formulahendry/vscode-acp/discussions) or reach out to the maintainer.

---

Thank you for contributing! 🚀
