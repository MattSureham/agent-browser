import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useBrowserStore } from '../store/browserStore';
import { ActionTimeline, ActionOverlay } from './ActionVisualizer';
import { 
  Send, 
  Play, 
  Square, 
  Bot, 
  User, 
  Terminal,
  Settings,
  Trash2,
  Wand2,
  MousePointerClick,
  Loader2,
  MessageSquare
} from 'lucide-react';

interface SidebarProps {
  onSendMessage: (message: string) => void;
  onExecuteTask: (task: string) => void;
  onOpenSettings: () => void;
}

const SUGGESTED_TASKS = [
  'Search for "news" and click the first result',
  'Fill out the contact form with test data',
  'Scroll down and find the pricing section',
  'Click the login button and wait for the page',
  'Navigate to the About page and summarize it',
];

export const Sidebar: React.FC<SidebarProps> = ({ 
  onSendMessage, 
  onExecuteTask, 
  onOpenSettings 
}) => {
  const [input, setInput] = useState('');
  const [taskInput, setTaskInput] = useState('');
  const [activeTab, setActiveTab] = useState<'chat' | 'tasks' | 'actions'>('chat');
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [isTaskMode, setIsTaskMode] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  
  const { 
    messages, 
    isProcessing, 
    pendingActions, 
    llmConfig,
    sidebarWidth,
    clearMessages,
    setProcessing
  } = useBrowserStore();

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl/Cmd + Enter to send
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        if (activeTab === 'chat' && input.trim()) {
          handleSend();
        } else if (activeTab === 'tasks' && taskInput.trim()) {
          handleExecuteTask();
        }
      }
      // Escape to cancel
      if (e.key === 'Escape' && isProcessing) {
        setProcessing(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTab, input, taskInput, isProcessing]);

  const handleSend = useCallback(() => {
    if (!input.trim() || isProcessing) return;
    onSendMessage(input);
    setInput('');
    setShowSuggestions(false);
  }, [input, isProcessing, onSendMessage]);

  const handleExecuteTask = useCallback(() => {
    if (!taskInput.trim() || isProcessing) return;
    onExecuteTask(taskInput);
    setTaskInput('');
  }, [taskInput, isProcessing, onExecuteTask]);

  const handleSuggestionClick = (suggestion: string) => {
    if (isTaskMode) {
      setTaskInput(suggestion);
    } else {
      setInput(suggestion);
      inputRef.current?.focus();
    }
  };

  const handleStop = () => {
    setProcessing(false);
  };

  return (
    <div 
      className="flex flex-col bg-gray-800 border-l border-gray-700 h-full"
      style={{ width: sidebarWidth }}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-gray-700">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
            <Bot size={18} className="text-white" />
          </div>
          <div>
            <h3 className="font-medium text-sm">Agent</h3>
            <div className="flex items-center gap-1 text-xs text-gray-400">
              {llmConfig ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-green-500" />
                  {llmConfig.provider === 'openai' ? 'GPT' : 
                   llmConfig.provider === 'anthropic' ? 'Claude' : 
                   'Local'}
                </>
              ) : (
                <>
                  <span className="w-2 h-2 rounded-full bg-gray-500" />
                  Not configured
                </>
              )}
            </div>
          </div>
        </div>

        <button
          onClick={onOpenSettings}
          className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
          title="Settings"
        >
          <Settings size={18} />
        </button>
      </div>

      {/* Mode Toggle */}
      <div className="p-2 border-b border-gray-700">
        <div className="flex bg-gray-700 rounded-lg p-1">
          <button
            onClick={() => {
              setIsTaskMode(false);
              setActiveTab('chat');
            }}
            className={`flex-1 py-1.5 px-3 rounded-md text-sm font-medium transition-all flex items-center justify-center gap-2 ${
              !isTaskMode 
                ? 'bg-gray-600 text-white shadow-sm' 
                : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            <MessageSquare size={14} /> Chat
          </button>
          <button
            onClick={() => {
              setIsTaskMode(true);
              setActiveTab('tasks');
            }}
            className={`flex-1 py-1.5 px-3 rounded-md text-sm font-medium transition-all flex items-center justify-center gap-2 ${
              isTaskMode 
                ? 'bg-blue-600 text-white shadow-sm' 
                : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            <Wand2 size={14} /> Task Mode
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-700">
        {[
          { id: 'chat', label: 'Chat', icon: Bot },
          { id: 'actions', label: 'Actions', icon: Terminal },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 py-2 px-4 text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
              activeTab === tab.id 
                ? 'text-blue-400 border-b-2 border-blue-400' 
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <tab.icon size={14} />
            {tab.label}
            {tab.id === 'actions' && pendingActions.length > 0 && (
              <span className="bg-blue-600 text-white text-xs px-1.5 py-0.5 rounded-full">
                {pendingActions.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'chat' && !isTaskMode && (
          <div className="flex flex-col h-full">
            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 && showSuggestions && (
                <div className="space-y-3">
                  <p className="text-sm text-gray-500 text-center">Try asking me to:</p>
                  {SUGGESTED_TASKS.slice(0, 3).map((task) => (
                    <button
                      key={task}
                      onClick={() => handleSuggestionClick(task)}
                      className="w-full p-3 text-left text-sm bg-gray-700/50 hover:bg-gray-700 rounded-lg transition-colors text-gray-300"
                    >
                      {task}
                    </button>
                  ))}
                </div>
              )}
              
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    msg.role === 'user' 
                      ? 'bg-blue-600' 
                      : msg.role === 'system'
                      ? 'bg-gray-600'
                      : 'bg-gradient-to-br from-green-500 to-emerald-600'
                  }`}>
                    {msg.role === 'user' ? <User size={14} /> : <Bot size={14} />}
                  </div>
                  
                  <div className={`max-w-[80%] rounded-2xl p-3 text-sm ${
                    msg.role === 'user' 
                      ? 'bg-blue-600 text-white rounded-br-md' 
                      : 'bg-gray-700 text-gray-100 rounded-bl-md'
                  }`}>
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                    {msg.actions && msg.actions.length > 0 && (
                      <div className="mt-2 flex items-center gap-1 text-xs opacity-70">
                        <MousePointerClick size={12} />
                        {msg.actions.length} action{msg.actions.length > 1 ? 's' : ''}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              
              {isProcessing && (
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center">
                    <Bot size={14} />
                  </div>
                  <div className="bg-gray-700 rounded-2xl rounded-bl-md p-3">
                    <div className="flex items-center gap-2">
                      <div className="typing-indicator">
                        <span /><span /><span />
                      </div>
                      <button
                        onClick={handleStop}
                        className="ml-2 text-xs text-red-400 hover:text-red-300 flex items-center gap-1"
                      >
                        <Square size={10} /> Stop
                      </button>
                    </div>
                  </div>
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-4 border-t border-gray-700">
              {!llmConfig ? (
                <button
                  onClick={onOpenSettings}
                  className="w-full py-3 px-4 bg-amber-600/20 border border-amber-600/50 rounded-xl text-amber-400 text-sm hover:bg-amber-600/30 transition-colors"
                >
                  ⚙️ Configure an AI to get started
                </button>
              ) : (
                <div className="relative">
                  <textarea
                    ref={inputRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    placeholder="Ask me anything... (Shift+Enter for new line)"
                    disabled={isProcessing}
                    rows={1}
                    className="w-full bg-gray-700 border border-gray-600 rounded-xl pl-4 pr-12 py-3 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 resize-none disabled:opacity-50"
                    style={{ minHeight: '48px', maxHeight: '120px' }}
                  />
                  <button
                    onClick={handleSend}
                    disabled={isProcessing || !input.trim()}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <Send size={16} />
                  </button>
                </div>
              )}
              <p className="text-xs text-gray-500 mt-2 text-center">
                Ctrl+Enter to send · Esc to stop
              </p>
            </div>
          </div>
        )}

        {activeTab === 'chat' && isTaskMode && (
          <div className="flex flex-col h-full p-4">
            <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-3 mb-4">
              <div className="flex items-start gap-2">
                <Wand2 size={16} className="text-blue-400 mt-0.5" />
                <div className="text-sm text-blue-100">
                  <p className="font-medium">Task Mode</p>
                  <p className="text-blue-300/80 text-xs mt-1">
                    I\'ll work autonomously to complete multi-step tasks. Watch the Actions tab to see my progress.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex-1 flex flex-col gap-2 mb-4">
              <p className="text-sm text-gray-400">What should I do?</p>
              <textarea
                value={taskInput}
                onChange={(e) => setTaskInput(e.target.value)}
                placeholder="e.g., Search for restaurants near Central Park, click the first result, and find the phone number..."
                disabled={isProcessing || !llmConfig}
                className="flex-1 bg-gray-700 border border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500 resize-none disabled:opacity-50"
              />
            </div>
            
            <div className="space-y-2">
              <p className="text-xs text-gray-500">Suggested tasks:</p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_TASKS.map((task) => (
                  <button
                    key={task}
                    onClick={() => setTaskInput(task)}
                    disabled={isProcessing}
                    className="text-xs px-3 py-1.5 bg-gray-700 hover:bg-gray-600 rounded-full text-gray-300 disabled:opacity-50 transition-colors"
                  >
                    {task.length > 40 ? task.slice(0, 40) + '...' : task}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleExecuteTask}
              disabled={isProcessing || !taskInput.trim() || !llmConfig}
              className="w-full mt-4 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl font-medium transition-colors flex items-center justify-center gap-2"
            >
              {isProcessing ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Running...
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleStop(); }}
                    className="ml-2 px-2 py-1 bg-red-600 rounded text-xs hover:bg-red-700"
                  >
                    Stop
                  </button>
                </>
              ) : (
                <><Play size={18} /> Execute Task</>
              )}
            </button>

            {!llmConfig && (
              <button
                onClick={onOpenSettings}
                className="w-full mt-2 py-2 text-sm text-amber-400 hover:text-amber-300"
              >
                Configure AI to enable tasks →
              </button>
            )}
          </div>
        )}

        {activeTab === 'actions' && (
          <div className="flex flex-col h-full">
            <div className="flex items-center justify-between p-3 border-b border-gray-700">
              <div className="flex items-center gap-2">
                <Terminal size={16} className="text-gray-400" />
                <span className="text-sm font-medium">Action History</span>
              </div>
              <button
                onClick={() => { clearMessages(); }}
                className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-red-900/20 rounded-lg transition-colors"
                title="Clear history"
              >
                <Trash2 size={14} />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4">
              <ActionTimeline />
            </div>
          </div>
        )}
      </div>

      <ActionOverlay />
    </div>
  );
};
