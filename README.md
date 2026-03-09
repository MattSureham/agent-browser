# Agent Browser

An AI-powered browser with a copilot sidebar that works with **any LLM** — cloud APIs (OpenAI, Anthropic) or **local models** (Ollama, LM Studio, Text Generation WebUI).

## Features

- **🔌 Universal LLM Support**: Works with OpenAI, Anthropic, Ollama, LM Studio, or any OpenAI-compatible API
- **🏠 Local-First**: Run entirely offline with local models — no data leaves your machine
- **👁️ Vision Support**: LLMs with vision capabilities can see the page and perform actions
- **🖱️ Action Simulation**: Click, type, scroll, and navigate via AI control
- **💬 Copilot Sidebar**: Chat interface for natural language browsing assistance
- **🎯 Task Execution**: Give the AI multi-step tasks to accomplish autonomously
- **🔍 Auto-Discovery**: Automatically detects local servers (Ollama, LM Studio)

---

## Quick Start

### Prerequisites

- Node.js 18+
- A running LLM (cloud API key, or local server — see below)

### Installation

```bash
# Clone the repository
git clone https://github.com/MattSureham/agent-browser.git
cd agent-browser

# Install dependencies
npm install

# Start the proxy server (handles CORS for browsing)
node proxy-server.js

# In another terminal, start the dev server
npm run dev
```

Open http://localhost:5173 in your browser.

---

## Configuration

Click the **Settings** (gear) icon in the toolbar to configure your LLM.

### Option 1: Local LLMs (Recommended for Privacy)

#### Ollama (macOS/Linux/Windows)

1. **Install Ollama**: [ollama.com/download](https://ollama.com/download)

2. **Pull a vision model** (for page understanding):
   ```bash
   ollama pull llava
   # Or alternatives:
   # ollama pull llava-phi3    # Faster, smaller
   # ollama pull bakllava      # Better quality
   # ollama pull moondream     # Tiny, fast
   ```

3. **Start the server**:
   ```bash
   ollama serve
   ```

4. **In Agent Browser**:
   - Settings → Select "🖥️ Ollama (Local)"
   - The app will auto-detect running servers
   - Select your model (e.g., `llava`)
   - Click "Test Connection"
   - Save

#### LM Studio (All Platforms)

1. **Install LM Studio**: [lmstudio.ai](https://lmstudio.ai)

2. **Download a model** with vision support:
   - Search for "LLaVA" or "Qwen2-VL" in the app
   - Download a GGUF version (e.g., `llava-v1.5-7b-Q4_K_M.gguf`)

3. **Start the local server**:
   - Go to **Developer** tab
   - Click **Start Server** (defaults to port 1234)

4. **In Agent Browser**:
   - Settings → Select "🖥️ LM Studio (Local)"
   - The app will auto-detect the server
   - Select your loaded model
   - Test & Save

#### Text Generation WebUI (oobabooga)

1. **Install**: Follow [instructions](https://github.com/oobabooga/text-generation-webui)

2. **Enable API**:
   ```bash
   python server.py --api --listen
   ```

3. **Load a model** in the WebUI

4. **In Agent Browser**:
   - Settings → Select "🖥️ Text Generation WebUI"
   - URL: `http://localhost:5000/v1`
   - Test & Save

---

### Option 2: Cloud APIs

#### OpenAI

1. Get API key: [platform.openai.com](https://platform.openai.com)
2. Settings → Select "OpenAI"
3. Enter your API key
4. Choose model (e.g., `gpt-4o` for vision)
5. Save

#### Anthropic

1. Get API key: [console.anthropic.com](https://console.anthropic.com)
2. Settings → Select "Anthropic"
3. Enter your API key
4. Choose model (e.g., `claude-3-5-sonnet-20241022`)
5. Save

---

## Usage

### Chat Mode (Copilot)

Type natural language requests in the sidebar:

- *"Find me the weather in Tokyo"*
- *"Click the login button"*
- *"Scroll down and find the pricing section"*
- *"Summarize this article"*

### Task Mode

Switch to the **Tasks** tab for autonomous execution:

- *"Search for 'best pizza near me', click the first result, and find the phone number"*
- *"Go to GitHub, search for 'react', and star the first repository"*
- *"Fill out this contact form with my info"*

The AI will:
1. Plan the steps
2. Execute actions (click, type, scroll)
3. Verify results with screenshots (if vision-enabled)
4. Report back

### Actions Tab

Monitor what actions the AI is taking:
- Pending actions (queued)
- Executing actions (in progress)
- History (completed/failed)

---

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

---

## Supported Local Models

### Vision-Capable (Required for visual browsing)

| Model | Provider | Description | VRAM Required |
|-------|----------|-------------|---------------|
| **llava** | Ollama | General purpose vision | ~4GB |
| **llava-phi3** | Ollama | Faster, smaller vision | ~3GB |
| **bakllava** | Ollama | Higher quality vision | ~5GB |
| **moondream** | Ollama | Tiny, very fast | ~2GB |
| **qwen2-vl** | Ollama | Strong vision capabilities | ~6GB |
| **LLaVA-v1.5** | LM Studio | Good balance of speed/quality | ~4-8GB |
| **Qwen2-VL** | LM Studio | Excellent vision performance | ~6-10GB |

### Text-Only (Faster, no screenshot understanding)

- `llama3.2` / `llama3.1` — Fast, capable
- `mistral` / `mixtral` — Strong reasoning
- `phi4` / `phi3` — Tiny but capable
- `qwen2.5` — Great multilingual support
- `deepseek-r1` — Reasoning specialist

**Note**: Text-only models can still control the browser, but rely on DOM parsing instead of visual understanding. They're faster but less robust on complex pages.

---

## Action Types

The AI can execute these actions on the page:

| Action | Description | Parameters |
|--------|-------------|------------|
| `navigate` | Go to a URL | `url` |
| `click` | Click at screen coordinates | `x`, `y` |
| `clickElement` | Click element by selector | `selector` |
| `type` | Type at current focus | `text` |
| `typeInto` | Type into specific element | `selector`, `text` |
| `press` | Press a keyboard key | `key` (Enter, Tab, Escape, etc.) |
| `scroll` | Scroll page | `direction`, `amount` |
| `hover` | Move mouse to position | `x`, `y` |
| `wait` | Pause execution | `ms` |
| `screenshot` | Capture page for verification | — |

---

## Troubleshooting

### "Cannot connect to ollama/lmstudio"

1. Verify the server is running:
   ```bash
   # Ollama
   curl http://localhost:11434/api/tags
   
   # LM Studio
   curl http://localhost:1234/v1/models
   ```

2. Check the base URL in settings matches your server

3. For Ollama on macOS: Make sure you ran `ollama serve` (not just `ollama run`)

### "Model not found"

1. Pull the model first:
   ```bash
   ollama pull llava
   ```

2. For LM Studio: Ensure a model is loaded in the UI before starting the server

### "Vision not working"

Vision requires a multimodal model. Verify your model supports images:
- **Working**: llava, bakllava, qwen2-vl, LLaVA variants
- **Not working**: llama3, mistral, phi3 (text-only)

### Slow responses

Local LLMs can be slow on CPU. For better performance:
- Use a GPU (CUDA/Metal/MPS)
- Try smaller models (llava-phi3, moondream)
- Reduce `maxTokens` in settings
- Use a quantized model (Q4_K_M instead of Q8_0)

---

## Development

```bash
# Run in development mode
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

---

## Security Notes

- **Local LLMs**: Your data never leaves your machine
- **Cloud APIs**: API keys are stored in browser localStorage (for demo)
- **Production**: Use a backend proxy to protect API keys
- **Sandbox**: The iframe uses sandbox attributes to prevent malicious scripts

---

## License

MIT

---

## Related Projects

- [Ollama](https://ollama.com) — Run LLMs locally
- [LM Studio](https://lmstudio.ai) — Discover and run local LLMs
- [Text Generation WebUI](https://github.com/oobabooga/text-generation-webui) — Gradio web UI for LLMs
- [Playwright](https://playwright.dev) — Browser automation (inspiration for actions)
