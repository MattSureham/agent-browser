import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import type { LLMProvider, LLMMessage, LLMResponse, LLMConfig } from '../types';

export interface LocalServerInfo {
  name: string;
  url: string;
  status: 'online' | 'offline' | 'checking';
  models?: string[];
  error?: string;
}

// Predefined local server endpoints
export const LOCAL_SERVERS: Record<string, { url: string; modelsEndpoint: string }> = {
  ollama: {
    url: 'http://localhost:11434/v1',
    modelsEndpoint: 'http://localhost:11434/api/tags',
  },
  lmstudio: {
    url: 'http://localhost:1234/v1',
    modelsEndpoint: 'http://localhost:1234/v1/models',
  },
  textgen: {
    url: 'http://localhost:5000/v1',
    modelsEndpoint: 'http://localhost:5000/v1/models',
  },
  kobold: {
    url: 'http://localhost:5001/api/v1',
    modelsEndpoint: 'http://localhost:5001/api/v1/model',
  },
};

export const SUPPORTED_PROVIDERS: LLMProvider[] = [
  {
    id: 'openai',
    name: 'OpenAI',
    supportsVision: true,
    supportsStreaming: true,
    apiKeyRequired: true,
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    supportsVision: true,
    supportsStreaming: true,
    apiKeyRequired: true,
  },
  {
    id: 'ollama',
    name: '🖥️ Ollama (Local)',
    supportsVision: true,
    supportsStreaming: true,
    apiKeyRequired: false,
    baseUrl: 'http://localhost:11434/v1',
  },
  {
    id: 'lmstudio',
    name: '🖥️ LM Studio (Local)',
    supportsVision: true,
    supportsStreaming: true,
    apiKeyRequired: false,
    baseUrl: 'http://localhost:1234/v1',
  },
  {
    id: 'textgen',
    name: '🖥️ Text Generation WebUI',
    supportsVision: false,
    supportsStreaming: true,
    apiKeyRequired: false,
    baseUrl: 'http://localhost:5000/v1',
  },
  {
    id: 'custom',
    name: '🔌 Custom/OpenAI-compatible',
    supportsVision: true,
    supportsStreaming: true,
    apiKeyRequired: false,
  },
];

export const PROVIDER_MODELS: Record<string, string[]> = {
  openai: [
    'gpt-4o',
    'gpt-4o-mini',
    'gpt-4-turbo',
    'gpt-4-vision-preview',
  ],
  anthropic: [
    'claude-3-5-sonnet-20241022',
    'claude-3-opus-20240229',
    'claude-3-sonnet-20240229',
    'claude-3-haiku-20240307',
  ],
  ollama: [],
  lmstudio: [],
  textgen: [],
  custom: ['local-model'],
};

// Recommended vision models for local use
export const RECOMMENDED_LOCAL_VISION_MODELS = [
  { id: 'llava', name: 'LLaVA', provider: 'ollama', description: 'General purpose vision' },
  { id: 'llava-phi3', name: 'LLaVA-Phi3', provider: 'ollama', description: 'Faster, smaller vision' },
  { id: 'bakllava', name: 'BakLLaVA', provider: 'ollama', description: 'Better quality vision' },
  { id: 'moondream', name: 'Moondream', provider: 'ollama', description: 'Tiny vision model' },
  { id: 'qwen2-vl', name: 'Qwen2-VL', provider: 'ollama', description: 'Strong vision capabilities' },
];

export class LLMClient {
  private config: LLMConfig;
  private openaiClient?: OpenAI;
  private anthropicClient?: Anthropic;

  constructor(config: LLMConfig) {
    this.config = config;
    this.initializeClient();
  }

  private initializeClient() {
    switch (this.config.provider) {
      case 'openai':
        this.openaiClient = new OpenAI({
          apiKey: this.config.apiKey,
          dangerouslyAllowBrowser: true,
        } as any);
        break;
      case 'anthropic':
        this.anthropicClient = new Anthropic({
          apiKey: this.config.apiKey,
          dangerouslyAllowBrowser: true,
        } as any);
        break;
      case 'ollama':
        this.openaiClient = new OpenAI({
          baseURL: this.config.baseUrl || LOCAL_SERVERS.ollama.url,
          apiKey: 'ollama',
          dangerouslyAllowBrowser: true,
        } as any);
        break;
      case 'lmstudio':
        this.openaiClient = new OpenAI({
          baseURL: this.config.baseUrl || LOCAL_SERVERS.lmstudio.url,
          apiKey: 'lm-studio',
          dangerouslyAllowBrowser: true,
        } as any);
        break;
      case 'textgen':
        this.openaiClient = new OpenAI({
          baseURL: this.config.baseUrl || LOCAL_SERVERS.textgen.url,
          apiKey: 'textgen',
          dangerouslyAllowBrowser: true,
        } as any);
        break;
      case 'custom':
        this.openaiClient = new OpenAI({
          baseURL: this.config.baseUrl,
          apiKey: this.config.apiKey || 'local',
          dangerouslyAllowBrowser: true,
        } as any);
        break;
    }
  }

  // Static method to check if a local server is running
  static async checkLocalServer(provider: string): Promise<LocalServerInfo> {
    const server = LOCAL_SERVERS[provider];
    if (!server) {
      return { name: provider, url: '', status: 'offline', error: 'Unknown provider' };
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);

      const response = await fetch(server.modelsEndpoint, {
        method: 'GET',
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        return {
          name: provider,
          url: server.url,
          status: 'offline',
          error: `HTTP ${response.status}`,
        };
      }

      const data = await response.json();
      let models: string[] = [];

      // Parse different API response formats
      if (provider === 'ollama' && data.models) {
        models = data.models.map((m: any) => m.name || m.model);
      } else if (data.data) {
        // OpenAI-compatible format
        models = data.data.map((m: any) => m.id || m.model);
      } else if (Array.isArray(data)) {
        models = data.map((m: any) => m.id || m.model || m.name);
      }

      return {
        name: provider,
        url: server.url,
        status: 'online',
        models,
      };
    } catch (error: any) {
      return {
        name: provider,
        url: server.url,
        status: 'offline',
        error: error.name === 'AbortError' ? 'Connection timeout' : error.message,
      };
    }
  }

  // Check all local servers
  static async discoverLocalServers(): Promise<LocalServerInfo[]> {
    const checks = Object.keys(LOCAL_SERVERS).map(provider =>
      this.checkLocalServer(provider)
    );
    return Promise.all(checks);
  }

  // Get models for a local server
  static async getLocalModels(provider: string, customUrl?: string): Promise<string[]> {
    const server = LOCAL_SERVERS[provider];
    const url = customUrl || server?.url;
    
    if (!url) return [];

    try {
      const response = await fetch(url.replace('/v1', '/api/tags').replace('/v1/models', '/api/tags'), {
        method: 'GET',
      });

      if (!response.ok) return [];

      const data = await response.json();
      
      if (provider === 'ollama' && data.models) {
        return data.models.map((m: any) => m.name);
      }
      
      // Try OpenAI-compatible format
      const modelsRes = await fetch(`${url}/models`, { method: 'GET' });
      if (modelsRes.ok) {
        const modelsData = await modelsRes.json();
        return modelsData.data?.map((m: any) => m.id) || [];
      }

      return [];
    } catch {
      return [];
    }
  }

  async chat(messages: LLMMessage[]): Promise<LLMResponse> {
    switch (this.config.provider) {
      case 'openai':
      case 'ollama':
      case 'lmstudio':
      case 'textgen':
      case 'custom':
        return this.openAIChat(messages);
      case 'anthropic':
        return this.anthropicChat(messages);
      default:
        throw new Error(`Unsupported provider: ${this.config.provider}`);
    }
  }

  async *streamChat(messages: LLMMessage[]): AsyncGenerator<string> {
    switch (this.config.provider) {
      case 'openai':
      case 'ollama':
      case 'lmstudio':
      case 'textgen':
      case 'custom':
        yield* this.openAIStreamChat(messages);
        break;
      case 'anthropic':
        yield* this.anthropicStreamChat(messages);
        break;
      default:
        throw new Error(`Unsupported provider: ${this.config.provider}`);
    }
  }

  private async openAIChat(messages: LLMMessage[]): Promise<LLMResponse> {
    if (!this.openaiClient) throw new Error('OpenAI client not initialized');

    const formattedMessages = messages.map(m => {
      if (m.images && m.images.length > 0) {
        return {
          role: m.role,
          content: [
            { type: 'text', text: m.content },
            ...m.images.map(img => ({
              type: 'image_url' as const,
              image_url: { url: img.startsWith('data:') ? img : `data:image/png;base64,${img}` }
            }))
          ]
        };
      }
      return {
        role: m.role,
        content: m.content
      };
    });

    try {
      const response = await this.openaiClient.chat.completions.create({
        model: this.config.model,
        messages: formattedMessages as any,
        temperature: this.config.temperature ?? 0.7,
        max_tokens: this.config.maxTokens ?? 4096,
      });

      return {
        content: response.choices[0]?.message?.content || '',
        usage: response.usage ? {
          promptTokens: response.usage.prompt_tokens,
          completionTokens: response.usage.completion_tokens,
          totalTokens: response.usage.total_tokens,
        } : undefined,
      };
    } catch (error: any) {
      // Enhance error messages for local servers
      if (this.isLocalProvider()) {
        if (error.message?.includes('fetch failed') || error.message?.includes('ECONNREFUSED')) {
          throw new Error(
            `Cannot connect to ${this.config.provider} at ${this.config.baseUrl}. ` +
            `Make sure the server is running. For Ollama: 'ollama serve', for LM Studio: start the local server.`
          );
        }
        if (error.message?.includes('model') && error.message?.includes('not found')) {
          throw new Error(
            `Model "${this.config.model}" not found. ` +
            `Run 'ollama pull ${this.config.model}' or check available models in your local server UI.`
          );
        }
      }
      throw error;
    }
  }

  private async *openAIStreamChat(messages: LLMMessage[]): AsyncGenerator<string> {
    if (!this.openaiClient) throw new Error('OpenAI client not initialized');

    const formattedMessages = messages.map(m => {
      if (m.images && m.images.length > 0) {
        return {
          role: m.role,
          content: [
            { type: 'text', text: m.content },
            ...m.images.map(img => ({
              type: 'image_url' as const,
              image_url: { url: img.startsWith('data:') ? img : `data:image/png;base64,${img}` }
            }))
          ]
        };
      }
      return {
        role: m.role,
        content: m.content
      };
    });

    try {
      const stream = await this.openaiClient.chat.completions.create({
        model: this.config.model,
        messages: formattedMessages as any,
        temperature: this.config.temperature ?? 0.7,
        max_tokens: this.config.maxTokens ?? 4096,
        stream: true,
      });

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content;
        if (content) {
          yield content;
        }
      }
    } catch (error: any) {
      if (this.isLocalProvider()) {
        if (error.message?.includes('fetch failed') || error.message?.includes('ECONNREFUSED')) {
          throw new Error(
            `Cannot connect to ${this.config.provider}. Make sure your local server is running.`
          );
        }
      }
      throw error;
    }
  }

  private async anthropicChat(messages: LLMMessage[]): Promise<LLMResponse> {
    if (!this.anthropicClient) throw new Error('Anthropic client not initialized');

    const systemMessage = messages.find(m => m.role === 'system')?.content;
    const userMessages = messages.filter(m => m.role !== 'system');

    const formattedMessages = userMessages.map(m => {
      if (m.images && m.images.length > 0) {
        return {
          role: m.role,
          content: [
            { type: 'text' as const, text: m.content },
            ...m.images.map(img => ({
              type: 'image' as const,
              source: {
                type: 'base64' as const,
                media_type: 'image/png' as const,
                data: img.replace(/^data:image\/[^;]+;base64,/, '')
              }
            }))
          ]
        };
      }
      return {
        role: m.role,
        content: m.content
      };
    });

    const response = await this.anthropicClient.messages.create({
      model: this.config.model,
      max_tokens: this.config.maxTokens ?? 4096,
      temperature: this.config.temperature ?? 0.7,
      system: systemMessage,
      messages: formattedMessages as any,
    });

    const content = response.content
      .filter((c): c is { type: 'text'; text: string } => c.type === 'text')
      .map(c => c.text)
      .join('');

    return {
      content,
      usage: {
        promptTokens: response.usage.input_tokens,
        completionTokens: response.usage.output_tokens,
        totalTokens: response.usage.input_tokens + response.usage.output_tokens,
      },
    };
  }

  private async *anthropicStreamChat(messages: LLMMessage[]): AsyncGenerator<string> {
    if (!this.anthropicClient) throw new Error('Anthropic client not initialized');

    const systemMessage = messages.find(m => m.role === 'system')?.content;
    const userMessages = messages.filter(m => m.role !== 'system');

    const formattedMessages = userMessages.map(m => {
      if (m.images && m.images.length > 0) {
        return {
          role: m.role,
          content: [
            { type: 'text' as const, text: m.content },
            ...m.images.map(img => ({
              type: 'image' as const,
              source: {
                type: 'base64' as const,
                media_type: 'image/png' as const,
                data: img.replace(/^data:image\/[^;]+;base64,/, '')
              }
            }))
          ]
        };
      }
      return {
        role: m.role,
        content: m.content
      };
    });

    const stream = await this.anthropicClient.messages.create({
      model: this.config.model,
      max_tokens: this.config.maxTokens ?? 4096,
      temperature: this.config.temperature ?? 0.7,
      system: systemMessage,
      messages: formattedMessages as any,
      stream: true,
    });

    for await (const chunk of stream) {
      if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
        yield chunk.delta.text;
      }
    }
  }

  private isLocalProvider(): boolean {
    return ['ollama', 'lmstudio', 'textgen', 'custom'].includes(this.config.provider);
  }
}
