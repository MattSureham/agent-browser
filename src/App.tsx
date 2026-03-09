import { useEffect, useRef, useState } from 'react';
import { BrowserFrame } from './components/BrowserFrame';
import { Sidebar } from './components/Sidebar';
import { AddressBar } from './components/AddressBar';
import { SettingsModal } from './components/SettingsModal';
import { useBrowserStore } from './store/browserStore';
import { BrowserAgent } from './services/agent';
import type { BrowserAction } from './types';
import { Settings, PanelRight } from 'lucide-react';

const agent = new BrowserAgent();

function App() {
  const [showSettings, setShowSettings] = useState(false);
  const frameRef = useRef<HTMLIFrameElement>(null);
  
  const {
    isSidebarOpen,
    toggleSidebar,
    llmConfig,
    setLLMConfig,
    addMessage,
    addAction,
    updateAction,
    completeAction,
    failAction,
    setProcessing,
  } = useBrowserStore();

  // Initialize agent when config changes
  useEffect(() => {
    if (llmConfig) {
      agent.initialize(llmConfig);
    }
  }, [llmConfig]);

  // Set up agent callbacks
  useEffect(() => {
    agent.onAction(async (action: BrowserAction) => {
      addAction(action);
      updateAction(action.id, { status: 'executing' });

      try {
        const result = await executeAction(action);
        completeAction(action.id, result);
        return result;
      } catch (error) {
        failAction(action.id, String(error));
        throw error;
      }
    });

    agent.onScreenshot(async () => {
      return captureScreenshot();
    });
  }, []);

  const executeAction = async (action: BrowserAction): Promise<any> => {
    const frame = frameRef.current;
    if (!frame?.contentWindow) throw new Error('Browser frame not ready');

    const frameDoc = frame.contentDocument || frame.contentWindow.document;

    switch (action.type) {
      case 'navigate':
        frame.src = action.params.url;
        await new Promise(r => setTimeout(r, 2000));
        return { success: true, url: action.params.url };

      case 'click':
        simulateClick(action.params.x, action.params.y);
        return { success: true };

      case 'clickElement':
        const clickEl = frameDoc.getElementById(action.params.elementId) ||
                   frameDoc.querySelector(action.params.selector);
        if (clickEl) {
          (clickEl as HTMLElement).click();
          return { success: true };
        }
        throw new Error('Element not found');

      case 'type':
        const activeEl = frameDoc.activeElement as HTMLInputElement;
        if (activeEl) {
          activeEl.value = action.params.text;
          activeEl.dispatchEvent(new Event('input', { bubbles: true }));
          return { success: true };
        }
        throw new Error('No active input element');

      case 'typeInto':
        const targetInput = frameDoc.querySelector(action.params.selector) as HTMLInputElement;
        if (targetInput) {
          targetInput.value = action.params.text;
          targetInput.dispatchEvent(new Event('input', { bubbles: true }));
          return { success: true };
        }
        throw new Error('Target element not found');

      case 'press':
        const keyEvent = new KeyboardEvent('keydown', {
          key: action.params.key,
          bubbles: true
        });
        frameDoc.dispatchEvent(keyEvent);
        return { success: true };

      case 'scroll':
        const direction = action.params.direction;
        const amount = action.params.amount || 300;
        if (direction === 'down') frameDoc.documentElement.scrollTop += amount;
        if (direction === 'up') frameDoc.documentElement.scrollTop -= amount;
        return { success: true };

      case 'hover':
        // Visual feedback only - real hover requires more complex implementation
        return { success: true };

      case 'wait':
        await new Promise(r => setTimeout(r, action.params.ms || 1000));
        return { success: true };

      case 'screenshot':
        const screenshot = await captureScreenshot();
        return { success: true, screenshot };

      default:
        throw new Error(`Unknown action type: ${action.type}`);
    }
  };

  const simulateClick = (x: number, y: number) => {
    const overlay = document.getElementById('cursor-overlay');
    if (overlay) {
      overlay.style.left = `${x}px`;
      overlay.style.top = `${y}px`;
      overlay.style.display = 'block';
      
      setTimeout(() => {
        overlay.style.display = 'none';
      }, 500);
    }

    const frame = frameRef.current;
    if (frame?.contentWindow) {
      const frameDoc = frame.contentDocument || frame.contentWindow.document;
      const el = frameDoc.elementFromPoint(x, y) as HTMLElement;
      if (el) {
        el.click();
      }
    }
  };

  const captureScreenshot = async (): Promise<string> => {
    const frame = frameRef.current;
    if (!frame) return '';

    // Use html2canvas or similar in production
    // For now, return a placeholder
    return '';
  };

  const handleSendMessage = async (message: string) => {
    if (!llmConfig) {
      setShowSettings(true);
      return;
    }

    setProcessing(true);
    
    addMessage({
      id: Date.now().toString(),
      role: 'user',
      content: message,
      timestamp: Date.now(),
    });

    const screenshot = await captureScreenshot();

    try {
      const response = await agent.chatWithVision(message, screenshot || undefined);
      
      addMessage({
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response,
        timestamp: Date.now(),
      });

      // Parse and execute any actions
      const parsed = agent.parseResponse(response);
      if (parsed.action) {
        await executeAction(parsed.action);
      }
    } catch (error) {
      addMessage({
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `Error: ${error}`,
        timestamp: Date.now(),
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleTaskExecution = async (task: string) => {
    if (!llmConfig) {
      setShowSettings(true);
      return;
    }

    setProcessing(true);
    
    addMessage({
      id: Date.now().toString(),
      role: 'user',
      content: `Task: ${task}`,
      timestamp: Date.now(),
    });

    try {
      await agent.executeTask(task, 10);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-900 text-white">
      {/* Header */}
      <header className="flex items-center gap-2 px-4 py-2 bg-gray-800 border-b border-gray-700">
        <button
          onClick={toggleSidebar}
          className={`p-2 rounded-lg transition-colors ${
            isSidebarOpen ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white hover:bg-gray-700'
          }`}
          title="Toggle Copilot"
        >
          <PanelRight size={20} />
        </button>

        <div className="flex-1">
          <AddressBar />
        </div>

        <button
          onClick={() => setShowSettings(true)}
          className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
          title="Settings"
        >
          <Settings size={20} />
        </button>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        <div className={`flex-1 relative ${isSidebarOpen ? 'mr-0' : ''}`}>
          <BrowserFrame ref={frameRef} />
          
          {/* Simulated Cursor Overlay */}
          <div
            id="cursor-overlay"
            className="simulated-cursor fixed w-4 h-4 bg-blue-500 rounded-full pointer-events-none hidden"
            style={{ transform: 'translate(-50%, -50%)' }}
          >
            <div className="absolute inset-0 bg-blue-500 rounded-full animate-ping opacity-50"></div>
          </div>
        </div>

        {isSidebarOpen && (
          <Sidebar 
            onSendMessage={handleSendMessage}
            onExecuteTask={handleTaskExecution}
          />
        )}
      </div>

      {/* Settings Modal */}
      {showSettings && (
        <SettingsModal
          config={llmConfig}
          onSave={setLLMConfig}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}

export default App;
