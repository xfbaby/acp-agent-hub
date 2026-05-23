# ACP Client — 多平台 AI 智能体集线器

<p align="center">
  <strong>一套协议，三个平台，十一个 AI 智能体</strong>
  <br />
  在 VS Code、终端和手机上连接任意兼容 ACP 协议的 AI 编程智能体
</p>

<p align="center">
  <a href="https://marketplace.visualstudio.com/items?itemName=formulahendry.acp-client"><img src="https://img.shields.io/badge/VS%20Code-Marketplace-blue?logo=visualstudiocode" alt="VS Code Marketplace" /></a>
  <a href="https://www.npmjs.com/package/@acp-mobile/cli"><img src="https://img.shields.io/npm/v/@acp-mobile/cli?label=CLI" alt="CLI npm" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green" alt="MIT License" /></a>
  <a href="https://github.com/formulahendry/vscode-acp/actions"><img src="https://img.shields.io/github/actions/workflow/status/formulahendry/vscode-acp/.github/workflows/ci.yml?branch=main" alt="CI Status" /></a>
  <a href="https://agentclientprotocol.com"><img src="https://img.shields.io/badge/ACP-Protocol-purple" alt="ACP Protocol" /></a>
  <br />
  <a href="#vscode-扩展">VS Code</a> ·
  <a href="#cli-命令行">CLI</a> ·
  <a href="#移动端应用">移动端</a> ·
  <a href="#项目结构">项目结构</a> ·
  <a href="CONTRIBUTING.md">参与贡献</a>
</p>

<p align="center">
  <a href="README.md">English</a>
</p>

---

**ACP Client** 是一个开源的 [Agent Client Protocol (ACP)](https://agentclientprotocol.com/)（智能体客户端协议）多平台实现。它像一个"AI 智能体集线器"，让你在 **VS Code、终端和手机** 三个平台上连接、切换和使用各类 ACP 兼容的 AI 编程智能体。

| 平台 | 目录 | 说明 |
|----------|---------|-------------|
| **VS Code 扩展** | `packages\vscode` | VS Code 内的聊天面板和会话管理 |
| **CLI 命令行** | `packages\cli` | 终端中的交互式 REPL 和一次性命令 |
| **移动端应用** | `packages\mobile` | 通过 WebSocket 中继在手机上连接智能体 |

这意味着你可以从任意界面使用 **GitHub Copilot、Claude Code、Gemini CLI、Qwen Code（通义千问）、Auggie CLI、Qoder CLI、Codex CLI、OpenCode、OpenClaw、Kiro CLI、Hermes Agent** 这 11 个 AI 编程智能体，完全不受供应商锁定。

---

## 目录

- [为什么选择 ACP？](#为什么选择-acp)
- [架构概览](#架构概览)
- [平台支持](#平台支持)
  - [VS Code 扩展](#vscode-扩展)
  - [CLI 命令行](#cli-命令行)
  - [移动端应用](#移动端应用)
- [支持的智能体](#支持的智能体)
- [快速开始](#快速开始)
- [项目结构](#项目结构)
- [开发指南](#开发指南)
- [相关项目](#相关项目)
- [参与贡献](#参与贡献)
- [许可证](#许可证)

---

## 为什么选择 ACP？

当前 AI 编程工具生态高度碎片化，每个智能体都有自己的界面、协议和集成方式。**ACP**（Agent Client Protocol）通过一个标准的 JSON-RPC 2.0 协议解决了这个问题——任何智能体都可以实现它，任何客户端都可以使用它。

| 问题 | ACP 解决方案 |
|---------|-------------|
| 每个智能体都需要独立 UI | 一个客户端，多个智能体 |
| 切换智能体等于切换工具 | 下拉菜单原地切换 |
| 手机上使用桌面端智能体 | WebSocket 中继服务器 + 移动客户端 |
| 专有协议锁定 | 开放标准（JSON-RPC 2.0 over stdio/WebSocket） |

ACP 就是 AI 编程智能体的 **USB-C** —— 一个接口通用所有设备。

---

## 架构概览

```
                          ┌──────────────────────────────────────┐
                          │         ACP Client (VS Code)          │
                          │  ┌─────────┐  ┌────────┐  ┌────────┐ │
                          │  │ 聊天    │  │ 会话   │  │ 状态   │ │
                          │  │ Webview │  │  树    │  │  栏    │ │
                          │  └────┬────┘  └────┬───┘  └────┬───┘ │
                          │       │             │            │     │
                          │  ┌────▼─────────────▼────────────▼───┐ │
                          │  │          SessionManager           │ │
                          │  │   ConnectionManager  AgentManager │ │
                          │  └────┬──────────────────────────────┘ │
                          └───────│─────────────────────────────────┘
                                  │ ACP 协议 (JSON-RPC 2.0 over stdio)
          ┌───────────────────────┼───────────────────────────────────────┐
          │                       │                                       │
          ▼                       ▼                                       ▼
  ┌───────────────┐     ┌──────────────────┐                    ┌───────────────┐
  │  CLI 客户端   │     │  ACP 兼容的       │    WebSocket      │  移动端应用   │
  │ (commander)   │     │  AI 智能体进程    │◄──────────────────►│ (React Native)│
  │ REPL / 聊天   │     │                   │                    │               │
  └───────┬───────┘     │ Claude Code       │                    │  聊天 UI      │
          │             │ Gemini CLI        │                    └───────┬───────┘
          │             │ GitHub Copilot    │                            │
          │             │ Qwen Code         │                    ┌───────▼───────┐
          │             │ Codex CLI         │                    │ 中继服务器    │
          │             │ ...               │                    │ (WebSocket)   │
          │             └───────────────────┘                    │ + SQLite      │
          │                                                      └───────────────┘
          └────────────────── 共享核心 ───────────────────┘
```

所有平台共享同一个**核心库** (`packages/shared/`)，包含 ACP 客户端实现、会话管理和类型定义。每个平台提供自己的 UI 层和平台特定的适配器（文件系统、终端、权限管理）。

---

## 平台支持

### VS Code 扩展

在 VS Code 活动栏中添加 ACP 面板，提供以下功能：

- **聊天面板 (Chat Webview)** — 完整 Markdown 渲染、工具调用可视化、思考过程流式动画展示
- **会话树 (Session Tree)** — 按智能体浏览历史会话，点击恢复上下文
- **文件系统集成** — 智能体通过 VS Code 文件系统 API 读写工作区文件
- **终端执行** — 实时捕获命令输出
- **权限管理** — 支持"每次询问"和"自动批准"两种策略
- **协议流量日志** — 实时查看所有 JSON-RPC 消息，方便调试

![ACP Client 截图](packages/vscode/resources/screenshot.png)

<details>
<summary><strong>内置命令列表</strong></summary>

| 命令 | 说明 |
|---------|-------------|
| `ACP: Connect to Agent` | 连接到智能体 |
| `ACP: Disconnect Agent` | 断开当前智能体 |
| `ACP: Restart Agent` | 重启智能体进程 |
| `ACP: New Conversation` | 开始新对话 |
| `ACP: Send Prompt` | 发送消息给智能体 |
| `ACP: Cancel Current Turn` | 取消当前响应 |
| `ACP: Set Agent Mode` | 切换智能体工作模式 |
| `ACP: Set Agent Model` | 切换智能体使用的模型 |
| `ACP: Attach File to Prompt` | 向消息附加文件 |
| `ACP: Show Protocol Traffic` | 查看 ACP 协议流量 |
| `ACP: Browse Agent Registry` | 浏览 ACP 智能体注册表 |

</details>

### CLI 命令行
![ACP Client 截图](packages/cli/resources/screenshot.png)

基于 [Commander.js](https://github.com/tj/commander.js) 构建：

```bash
# 交互式 REPL（默认）
acp

# 启动 REPL 并自动连接指定智能体
acp repl "Claude Code"

# 一次性聊天
acp chat "Claude Code" "解释一下这个代码库"

# 管理智能体
acp agent list

# 浏览会话
acp session list "Claude Code"
acp session show "Claude Code" <session-id>

# 配置管理
acp config list
acp config set defaultAgent "Gemini CLI"
```

### 移动端应用

React Native 移动应用，通过 WebSocket 中继服务器连接桌面端的智能体进程，让你在手机上使用 AI 编程助手。移动端仅支持聊天功能（无文件系统和终端能力）。

### 中继服务器

Node.js WebSocket 服务器 (`@acp-mobile/server`)，桥接移动客户端和智能体进程：

- WebSocket 到 stdio 的 ACP 协议中继转发
- SQLite 会话持久化存储
- Pino 结构化日志

---

## 支持的智能体

项目内置 **11 个预配置智能体**，开箱即用：

| 智能体 | 启动命令 | 提供商 |
|-------|---------|----------|
| **GitHub Copilot** | `npx @github/copilot-language-server@latest --acp` | GitHub (Microsoft) |
| **Claude Code** | `npx @agentclientprotocol/claude-agent-acp@latest` | Anthropic |
| **Gemini CLI** | `npx @google/gemini-cli@latest --experimental-acp` | Google |
| **Qwen Code（通义千问）** | `npx @qwen-code/qwen-code@latest --acp --experimental-skills` | 阿里巴巴 |
| **Auggie CLI** | `npx @augmentcode/auggie@latest --acp` | Augment |
| **Qoder CLI** | `npx @qoder-ai/qodercli@latest --acp` | Qoder AI |
| **Codex CLI** | `npx @zed-industries/codex-acp@latest` | OpenAI (via Zed) |
| **OpenCode** | `npx opencode-ai@latest acp` | 开源 |
| **OpenClaw** | `npx openclaw acp` | 开源 |
| **Kiro CLI** | `kiro-cli acp` | Kiro |
| **Hermes Agent** | `hermes acp` | Nous Research |

你也可以通过 VS Code 设置或 CLI 配置文件添加**任意自定义 ACP 兼容智能体**。

---

## 快速开始

### VS Code 扩展

**从源码本地运行（开发调试）**

```bash
cd packages/vscode
npm install
npm run compile
```

在 VS Code 中打开 `packages/vscode` 目录，按 `F5` 启动 Extension Development Host。

> **Windows + Claude Code 用户**：若连接失败并提示 `Internal error`，请确保已安装 [Claude Code CLI](https://docs.anthropic.com/en/docs/claude-code)，或在 VS Code 设置 `acp.agents` 中为 Claude Code 配置 `CLAUDE_CODE_EXECUTABLE` 环境变量。

### CLI 命令行


**从源码本地使用：**

```bash
cd packages/cli
npm install
npm run build
npm link          # 将 acp 命令链接到全局 PATH
acp agent list    # 验证安装
```

CLI 配置文件位于 `~/.config/acp/config.json`（Windows：`%USERPROFILE%\.config\acp\config.json`）。可通过 `acp config list` 查看当前配置。

### 中继服务器

```bash
cd packages/server
npm install
npm run build
npm start

# 默认监听 ws://localhost:3100
# 可通过环境变量 ACP_SERVER_PORT 修改端口
# 移动端通过此中继服务器连接
```

---

## 项目结构

这是一个使用 npm workspaces 管理的 **monorepo**。所有平台特定的包都在 `packages/` 下。

```
agenthub/
│
├── packages/
│   ├── vscode/                   # VS Code 扩展（独立 package.json、webpack、tsconfig）
│   │   ├── src/                  # 扩展源码
│   │   │   ├── extension.ts      # 入口文件
│   │   │   ├── config/           # 智能体配置和注册表客户端
│   │   │   ├── core/             # AgentManager、ConnectionManager、SessionManager
│   │   │   ├── handlers/         # 文件系统、终端、权限、会话更新处理器
│   │   │   ├── ui/               # 聊天面板、会话树、状态栏
│   │   │   └── utils/            # 日志、流适配、遥测
│   │   ├── resources/            # 图标、截图
│   │   └── .vscode/              # 扩展开发的启动配置和设置
│   │
│   ├── shared/                   # @acp-mobile/shared — 核心类型、管理器、MobileAcpClient
│   ├── cli/                      # @acp-mobile/cli — Commander.js 命令行客户端
│   ├── server/                   # @acp-mobile/server — WebSocket 中继服务器
│   └── mobile/                   # React Native 移动端应用
│
├── .github/workflows/            # CI/CD 流水线
├── docs/                         # 架构文档
│
├── package.json                  # Monorepo 根（npm workspaces）
├── tsconfig.base.json            # 共享 TypeScript 配置
├── eslint.config.mjs             # ESLint 配置
└── LICENSE                       # MIT 许可证
```

---

## 开发指南

### 环境要求

- Node.js 18+
- VS Code 1.85+（扩展开发需要）

### 安装

```bash
git clone https://github.com/formulahendry/vscode-acp.git
cd vscode-acp
npm install
```

### VS Code 扩展开发

```bash
cd packages/vscode
npm run compile          # webpack 构建
```

在 VS Code 中打开 `packages/vscode/` 文件夹，按 `F5` 启动 Extension Development Host 进行调试。

### CLI 开发

```bash
cd packages/cli
npm run build
```

### 测试

```bash
# 运行 VS Code 扩展测试
cd packages/vscode
npm run lint            # ESLint 检查（零警告策略）
npm run pretest         # 编译测试 + 代码检查
npm test                # 运行扩展测试

# 或从根目录运行（会执行所有 workspace）
npm test
```

### 打包 VSIX

```bash
cd packages/vscode
npm run package                          # webpack 生产构建
npx @vscode/vsce package                 # 打包为 .vsix 安装包
```

---

## 相关项目

- [ACP UI](https://github.com/formulahendry/acp-ui) — 现代化跨平台 ACP 桌面客户端（Tauri）
- [WeChat ACP](https://github.com/formulahendry/wechat-acp) — 将微信消息桥接到 ACP 智能体
- [Agent Client Protocol](https://agentclientprotocol.com/) — 开放标准协议

---

## 参与贡献

欢迎贡献代码！请阅读 [CONTRIBUTING.md](CONTRIBUTING.md) 了解参与指南。


