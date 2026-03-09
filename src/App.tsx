import { useEffect, useRef, useState } from 'react';
import { BrowserFrame } from './components/BrowserFrame';
import { Sidebar } from './components/Sidebar';
import { AddressBar } from './components/AddressBar';
import { SettingsModal } from './components/SettingsModal';
import { Onboarding } from './components/Onboarding';
import { ActionOverlay } from './components/ActionVisualizer';
import { useBrowserStore } from './store/browserStore';
import { BrowserAgent } from './services/agent';
import type { BrowserAction } from './types';
import { Settings, PanelRight, Keyboard } from 'lucide-react';

const agent = new BrowserAgent();

// Keyboard shortcuts help
const SHORTCUTS = [
  { key: 'Ctrl/Cmd + Enter', action: 'Send message / Execute task' },
  { key: 'Escape', action: 'Stop agent' },
  { key: 'Ctrl/Cmd + B', action: 'Toggle sidebar' },
  { key: 'Ctrl/Cmd + ,', action: 'Open settings' },
];

function App() {
  const [showSettings, setShowSettings] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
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
    setSimulatedCursor,
    setHighlightElement,
  } = useBrowserStore();

  // Check onboarding on mount
  useEffect(() => {
    const hasSeenOnboarding = localStorage.getItem('agent-browser-onboarding');
    if (!hasSeenOnboarding) {
      setShowOnboarding(true);
    }
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl/Cmd + B - Toggle sidebar
      if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
        e.preventDefault();
        toggleSidebar();
      }
      // Ctrl/Cmd + , - Open settings
      if ((e.ctrlKey || e.metaKey) && e.key === ',') {
        e.preventDefault();
        setShowSettings(true);
      }
      // ? - Show shortcuts
      if (e.key === '?' && !e.ctrlKey && !e.metaKey) {
        setShowShortcuts(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleSidebar]);

  // Initialize agent
  useEffect(() => {
    if (llmConfig) {
      agent.initialize(llmConfig);
    }
  }, [llmConfig]);

  // Agent callbacks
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

    agent.onScreenshot(async () => captureScreenshot());
  }, []);

  const executeAction = async (action: BrowserAction): Promise<any> => {
    const frame = frameRef.current;
    if (!frame?.contentWindow) throw new Error('Browser frame not ready');

    const frameDoc = frame.contentDocument || frame.contentWindow.document;

    // Show visual feedback
    if (action.type === 'click' && action.params.x && action.params.y) {
      setSimulatedCursor({ x: action.params.x, y: action.params.y, visible: true });
      await new Promise(r => setTimeout(r, 300));
    }

    switch (action.type) {
      case 'navigate':
        frame.src = action.params.url;
        await new Promise(r => setTimeout(r, 2000));
        setSimulatedCursor(null);
        return { success: true, url: action.params.url };

      case 'click':
        await simulateClick(action.params.x, action.params.y, frameDoc);
        setSimulatedCursor(null);
        return { success: true };

      case 'clickElement':
        const clickEl = frameDoc.querySelector(action.params.selector) ||
                   frameDoc.getElementById(action.params.elementId);
        if (clickEl) {
          const rect = clickEl.getBoundingClientRect();
          setHighlightElement({
            tagName: clickEl.tagName.toLowerCase(),
            bounds: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
            center: { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 },
          });
          await new Promise(r => setTimeout(r, 300));
          (clickEl as HTMLElement).click();
          setHighlightElement(null);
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
        setSimulatedCursor({ x: action.params.x, y: action.params.y, visible: true });
        await new Promise(r => setTimeout(r, 500));
        setSimulatedCursor(null);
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

  const simulateClick = async (x: number, y: number, frameDoc: Document) => {
    // Create visual cursor
    setSimulatedCursor({ x, y, visible: true });
    
    // Wait for visual effect
    await new Promise(r => setTimeout(r, 500));

    // Perform click
    const el = frameDoc.elementFromPoint(x, y) as HTMLElement;
    if (el) {
      el.click();
    }

    // Hide cursor after delay
    await new Promise(r => setTimeout(r, 200));
    setSimulatedCursor(null);
  };

  const captureScreenshot = async (): Promise<string> => {
    // In a real implementation, use html2canvas or similar
    // For now, return empty to avoid errors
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

    try {
      const response = await agent.chatWithVision(message);
      
      addMessage({
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response,
        timestamp: Date.now(),
      });

      const parsed = agent.parseResponse(response);
      if (parsed.action) {
        await executeAction(parsed.action);
      }
    } catch (error) {
      addMessage({
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `❌ Error: ${error}`,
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
          title="Toggle Sidebar (Ctrl+B)"
        >
          <PanelRight size={20} />
        </button>

        <div className="flex-1">
          <AddressBar />
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setShowShortcuts(true)}
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
            title="Keyboard Shortcuts (?)"
          >
            <Keyboard size={20} />
          </button>
          
          <button
            onClick={() => setShowSettings(true)}
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
            title="Settings (Ctrl+,)"
          >
            <Settings size={20} />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 relative">
          <BrowserFrame ref={frameRef} />
          <ActionOverlay />
        </div>

        {isSidebarOpen && (
          <Sidebar 
            onSendMessage={handleSendMessage}
            onExecuteTask={handleTaskExecution}
            onOpenSettings={() => setShowSettings(true)}
          />
        )}
      </div>

      {/* Modals */}
      {showOnboarding && (
        <Onboarding
          onComplete={() => setShowOnboarding(false)}
          onSkip={() => setShowOnboarding(false)}
        />
      )}

      {showSettings && (
        <SettingsModal
          config={llmConfig}
          onSave={setLLMConfig}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showShortcuts && (
        <div 
          className="fixed inset-0 bg-black/70 flex items-center justify-center z-50"
          onClick={() => setShowShortcuts(false)}
        >
          <div 
            className="bg-gray-800 rounded-xl p-6 w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Keyboard size={20} />
                Keyboard Shortcuts
              </h2>
              <button 
                onClick={() => setShowShortcuts(false)}
                className="text-gray-400 hover:text-white"
              >
                ×
              </button>
            </div>
            
            <div className="space-y-2">
              {SHORTCUTS.map(({ key, action }) => (
                <div key={key} className="flex items-center justify-between py-2 border-b border-gray-700 last:border-0">
                  <span className="text-gray-300">{action}</span>
                  <kbd className="px-2 py-1 bg-gray-700 rounded text-sm font-mono">{key}</kbd>
                </div>
              ))}
            </div>
            
            <p className="mt-4 text-sm text-gray-500 text-center">
              Press ? to show this help
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
