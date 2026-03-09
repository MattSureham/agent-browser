import { v4 as uuidv4 } from 'uuid';
import { LLMClient } from './llm';
import type { 
  BrowserAction, 
  ElementInfo, 
  LLMMessage,
  LLMConfig 
} from '../types';

const SYSTEM_PROMPT = `You are an AI browser agent that can control a web browser through visual understanding and precise actions.

When given a screenshot and task, you should:
1. Analyze the current page state
2. Plan the next steps to accomplish the goal
3. Execute actions using the available tools

Available Actions:
- navigate(url): Navigate to a URL
- click(x, y): Click at screen coordinates
- clickElement(elementId): Click on an element by ID
- type(text): Type text at the current focus
- typeInto(elementId, text): Type text into a specific element
- press(key): Press a keyboard key (Enter, Tab, Escape, etc.)
- scroll(direction, amount): Scroll up/down/left/right
- hover(x, y): Move mouse to coordinates
- screenshot(): Take a screenshot to verify state
- wait(ms): Wait for a specified duration

When responding:
1. Describe what you see on the page
2. Explain your plan
3. Provide actions in this JSON format:
���json
{
  "thought": "Your reasoning here",
  "action": {
    "type": "click",
    "params": { "x": 100, "y": 200 }
  },
  "continue": true
}
���

Set "continue" to false when the task is complete.`;

interface ParsedResponse {
  thought: string;
  action?: BrowserAction;
  continue: boolean;
}

export class BrowserAgent {
  private llmClient: LLMClient | null = null;
  private actionCallback: ((action: BrowserAction) => Promise<any>) | null = null;
  private screenshotCallback: (() => Promise<string>) | null = null;

  initialize(config: LLMConfig) {
    this.llmClient = new LLMClient(config);
  }

  onAction(callback: (action: BrowserAction) => Promise<any>) {
    this.actionCallback = callback;
  }

  onScreenshot(callback: () => Promise<string>) {
    this.screenshotCallback = callback;
  }

  async executeTask(task: string, maxSteps: number = 10): Promise<void> {
    if (!this.llmClient) throw new Error('Agent not initialized');

    let steps = 0;
    let continueExecution = true;

    while (continueExecution && steps < maxSteps) {
      steps++;

      // Take screenshot for context
      const screenshot = await this.screenshotCallback?.();
      
      // Build messages
      const messages: LLMMessage[] = [
        { role: 'system', content: SYSTEM_PROMPT },
        { 
          role: 'user', 
          content: `Task: ${task}\n\nStep ${steps}/${maxSteps}. Current page screenshot:`,
          images: screenshot ? [screenshot] : undefined
        }
      ];

      // Get LLM response
      const response = await this.llmClient.chat(messages);
      const parsed = this.parseResponse(response.content);

      // Execute action if present
      if (parsed.action && this.actionCallback) {
        const actionWithId: BrowserAction = {
          ...parsed.action,
          id: uuidv4(),
          timestamp: Date.now(),
          status: 'pending'
        };

        await this.actionCallback(actionWithId);
      }

      continueExecution = parsed.continue;
    }
  }

  async chatWithVision(message: string, screenshot?: string): Promise<string> {
    if (!this.llmClient) throw new Error('Agent not initialized');

    const messages: LLMMessage[] = [
      { role: 'system', content: SYSTEM_PROMPT },
      { 
        role: 'user', 
        content: message,
        images: screenshot ? [screenshot] : undefined
      }
    ];

    const response = await this.llmClient.chat(messages);
    return response.content;
  }

  async *streamChatWithVision(message: string, screenshot?: string): AsyncGenerator<string> {
    if (!this.llmClient) throw new Error('Agent not initialized');

    const messages: LLMMessage[] = [
      { role: 'system', content: SYSTEM_PROMPT },
      { 
        role: 'user', 
        content: message,
        images: screenshot ? [screenshot] : undefined
      }
    ];

    yield* this.llmClient.streamChat(messages);
  }

  parseResponse(content: string): ParsedResponse {
    // Extract JSON from markdown code blocks or raw JSON
    const jsonMatch = content.match(/```json\s*([\s\S]*?)```/) || 
                      content.match(/\{[\s\S]*\}/);
    
    if (jsonMatch) {
      try {
        const jsonStr = jsonMatch[1] || jsonMatch[0];
        const parsed = JSON.parse(jsonStr);
        return {
          thought: parsed.thought || '',
          action: parsed.action ? {
            ...parsed.action,
            id: uuidv4(),
            timestamp: Date.now(),
            status: 'pending'
          } : undefined,
          continue: parsed.continue ?? false
        };
      } catch {
        // Fall through to text parsing
      }
    }

    // Fallback: treat entire response as thought
    return {
      thought: content,
      continue: false
    };
  }
}

// Utility to extract clickable elements from page
export function extractInteractiveElements(doc: Document): ElementInfo[] {
  const selectors = [
    'a', 'button', 'input', 'textarea', 'select',
    '[role="button"]', '[role="link"]', '[role="checkbox"]',
    '[onclick]', '[tabindex]:not([tabindex="-1"])'
  ];

  const elements: ElementInfo[] = [];
  const seen = new Set<Element>();

  selectors.forEach(selector => {
    doc.querySelectorAll(selector).forEach(el => {
      if (seen.has(el)) return;
      seen.add(el);

      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      elements.push({
        tagName: el.tagName.toLowerCase(),
        id: el.id || undefined,
        className: el.className || undefined,
        text: el.textContent?.trim().slice(0, 100),
        href: (el as HTMLAnchorElement).href,
        bounds: {
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height
        },
        center: {
          x: rect.x + rect.width / 2,
          y: rect.y + rect.height / 2
        }
      });
    });
  });

  return elements;
}
