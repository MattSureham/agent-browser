import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import type { LLMProvider, LLMMessage, LLMResponse, LLMConfig } from '../types';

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
    name: 'Ollama (Local)',
    supportsVision: true,
    supportsStreaming: true,
    apiKeyRequired: false,
    baseUrl: 'http://localhost:11434',
  },
  {
    id: 'custom',
    name: 'Custom/OpenAI-compatible',
    supportsVision: true,
    supportsStreaming: true,
    apiKeyRequired: true,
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
  ollama: [
    'llava',
    'llava-phi3',
    'bakllava',
    'moondream',
  ],
  custom: [
    'custom-model',
  ],
};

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
        // Ollama uses OpenAI-compatible API
        this.openaiClient = new OpenAI({
          baseURL: this.config.baseUrl || 'http://localhost:11434/v1',
          apiKey: 'ollama',
          dangerouslyAllowBrowser: true,
        } as any);
        break;
      case 'custom':
        this.openaiClient = new OpenAI({
          baseURL: this.config.baseUrl,
          apiKey: this.config.apiKey,
          dangerouslyAllowBrowser: true,
        } as any);
        break;
    }
  }

  async chat(messages: LLMMessage[]): Promise<LLMResponse> {
    switch (this.config.provider) {
      case 'openai':
      case 'ollama':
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
}
