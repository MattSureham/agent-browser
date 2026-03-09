# Agent Browser

An AI-powered browser with a copilot sidebar that works with any LLM provider (OpenAI, Anthropic, Ollama, or custom OpenAI-compatible APIs).

## Features

- **🔌 Pluggable LLM Architecture**: Works with OpenAI, Anthropic, Ollama, or any OpenAI-compatible API
- **👁️ Vision Support**: LLMs with vision capabilities can see the page and perform actions
- **🖱️ Action Simulation**: Click, type, scroll, and navigate via AI control
- **💬 Copilot Sidebar**: Chat interface for natural language browsing assistance
- **🎯 Task Execution**: Give the AI multi-step tasks to accomplish

## Quick Start

```bash
# Install dependencies
npm install

# Start the proxy server (handles CORS)
node proxy-server.js

# In another terminal, start the dev server
npm run dev
```

Open http://localhost:5173 in your browser.

## Configuration

1. Click the **Settings** (gear) icon in the toolbar
2. Select your LLM provider:
   - **OpenAI**: Uses GPT-4o, GPT-4o-mini, etc.
   - **Anthropic**: Uses Claude 3.5 Sonnet, Opus, etc.
   - **Ollama**: Local models like llava for vision
   - **Custom**: Any OpenAI-compatible endpoint
3. Enter your API key (if required)
4. Click **Test Connection** to verify
5. Click **Save**

## Usage

### Chat Mode (Copilot)
- Type natural language requests in the sidebar
- "Find me the weather in Tokyo"
- "Click on the login button"
- "Scroll down and find the pricing section"

### Task Mode
- Switch to the **Tasks** tab
- Describe a multi-step goal
- The AI will plan and execute actions autonomously

### Actions Tab
- Monitor what actions the AI is taking
- See pending and completed actions with status

## Vision-Powered Actions

When using a vision-capable model (GPT-4o, Claude 3.5 Sonnet, llava):

1. The AI receives a screenshot of the current page
2. It identifies interactive elements visually
3. It can click precise coordinates
4. It verifies results with additional screenshots

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Agent Browser                         │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐    ┌──────────────────────────────┐   │
│  │  Browser Frame  │    │        Sidebar               │   │
│  │  (iframe/proxy) │    │  ┌────────────────────────┐  │   │
│  │                 │    │  │  Chat / Tasks / Actions │  │   │
│  │  ┌───────────┐  │    │  └────────────────────────┘  │   │
│  │  │   Page    │  │◄───│         LLM Client         │   │
│  │  │  Content  │  │    │    (OpenAI/Anthropic/...)   │   │
│  │  └───────────┘  │    │              ▲               │   │
│  └─────────────────┘    └──────────────┼───────────────┘   │
│                                        │                    │
│                              ┌─────────┴─────────┐         │
│                              │   Browser Agent   │         │
│                              │  (Action Parser   │         │
│                              │   & Controller)   │         │
│                              └───────────────────┘         │
└─────────────────────────────────────────────────────────────┘
```

## Action Types

The AI can execute these actions on the page:

| Action | Description | Parameters |
|--------|-------------|------------|
| `navigate` | Go to a URL | `url` |
| `click` | Click at coordinates | `x`, `y` |
| `clickElement` | Click element by selector | `selector` |
| `type` | Type at current focus | `text` |
| `typeInto` | Type into specific element | `selector`, `text` |
| `press` | Press a key | `key` |
| `scroll` | Scroll page | `direction`, `amount` |
| `hover` | Move mouse to position | `x`, `y` |
| `wait` | Pause execution | `ms` |
| `screenshot` | Capture page | - |

## Development

```bash
# Run in development mode
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Security Notes

- API keys are stored in browser localStorage (for demo purposes)
- In production, use a backend proxy to protect API keys
- The proxy server handles CORS but should be restricted in production
- Sandbox attributes on the iframe prevent malicious scripts

## License

MIT
