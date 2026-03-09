import React, { useState, useRef, useEffect } from 'react';
import { useBrowserStore } from '../store/browserStore';
import { Send, Play, Square, Bot, User, Terminal } from 'lucide-react';

interface SidebarProps {
  onSendMessage: (message: string) => void;
  onExecuteTask: (task: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onSendMessage, onExecuteTask }) => {
  const [input, setInput] = useState('');
  const [taskInput, setTaskInput] = useState('');
  const [activeTab, setActiveTab] = useState<'chat' | 'tasks' | 'actions'>('chat');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const { 
    messages, 
    isProcessing, 
    pendingActions, 
    actionHistory,
    llmConfig,
    sidebarWidth 
  } = useBrowserStore();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = () => {
    if (!input.trim() || isProcessing) return;
    onSendMessage(input);
    setInput('');
  };

  const handleExecuteTask = () => {
    if (!taskInput.trim() || isProcessing) return;
    onExecuteTask(taskInput);
    setTaskInput('');
  };

  return (
    <div 
      className="flex flex-col bg-gray-800 border-l border-gray-700 h-full"
      style={{ width: sidebarWidth }}
    >
      {/* Tabs */}
      <div className="flex border-b border-gray-700">
        {(['chat', 'tasks', 'actions'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2 px-4 text-sm font-medium transition-colors ${
              activeTab === tab 
                ? 'bg-blue-600 text-white' 
                : 'text-gray-400 hover:text-white hover:bg-gray-700'
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'chat' && (
          <div className="flex flex-col h-full">
            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 && (
                <div className="text-center text-gray-500 mt-8">
                  <Bot className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>{llmConfig ? 'Ask me to help you browse!' : 'Configure an LLM to get started'}</p>
                </div>
              )}
              
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    msg.role === 'user' ? 'bg-blue-600' : 'bg-green-600'
                  }`}>
                    {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
                  </div>
                  
                  <div className={`max-w-[80%] rounded-lg p-3 text-sm ${
                    msg.role === 'user' 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-gray-700 text-gray-100'
                  }`}>
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                    <div className="text-xs opacity-50 mt-1">
                      {new Date(msg.timestamp).toLocaleTimeString()}
                    </div>
                  </div>
                </div>
              ))}
              
              {isProcessing && (
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-green-600 flex items-center justify-center">
                    <Bot size={16} />
                  </div>
                  <div className="bg-gray-700 rounded-lg p-3">
                    <div className="typing-indicator">
                      <span></span>
                      <span></span>
                      <span></span>
                    </div>
                  </div>
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-4 border-t border-gray-700">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="Ask the AI..."
                  disabled={isProcessing || !llmConfig}
                  className="flex-1 bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500 disabled:opacity-50"
                />
                <button
                  onClick={handleSend}
                  disabled={isProcessing || !input.trim() || !llmConfig}
                  className="p-2 bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Send size={18} />
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'tasks' && (
          <div className="flex flex-col h-full p-4">
            <div className="mb-4">
              <label className="block text-sm text-gray-400 mb-2">Describe what you want to accomplish:</label>
              <textarea
                value={taskInput}
                onChange={(e) => setTaskInput(e.target.value)}
                placeholder="e.g., Search for 'weather in Tokyo' and click the first result..."
                disabled={isProcessing || !llmConfig}
                className="w-full h-32 bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500 resize-none disabled:opacity-50"
              />
            </div>
            
            <button
              onClick={handleExecuteTask}
              disabled={isProcessing || !taskInput.trim() || !llmConfig}
              className="w-full py-2 bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              {isProcessing ? <Square size={18} /> : <Play size={18} />}
              {isProcessing ? 'Running...' : 'Execute Task'}
            </button>

            {!llmConfig && (
              <p className="text-sm text-amber-500 mt-4 text-center">
                Configure an LLM in settings to enable task execution
              </p>
            )}
          </div>
        )}

        {activeTab === 'actions' && (
          <div className="flex flex-col h-full overflow-y-auto">
            <div className="p-4 border-b border-gray-700">
              <h3 className="text-sm font-medium text-gray-300 mb-2">Pending</h3>
              {pendingActions.length === 0 ? (
                <p className="text-sm text-gray-500">No pending actions</p>
              ) : (
                <div className="space-y-2">
                  {pendingActions.map((action) => (
                    <div key={action.id} className="bg-gray-700 rounded p-2 text-xs">
                      <div className="flex items-center gap-2">
                        <Terminal size={12} />
                        <span className="font-medium">{action.type}</span>
                        <span className={`ml-auto ${
                          action.status === 'executing' ? 'text-yellow-400' : 'text-gray-400'
                        }`}>
                          {action.status}
                        </span>
                      </div>
                      <div className="text-gray-400 mt-1">
                        {JSON.stringify(action.params)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            <div className="p-4">
              <h3 className="text-sm font-medium text-gray-300 mb-2">History</h3>
              {actionHistory.length === 0 ? (
                <p className="text-sm text-gray-500">No actions executed yet</p>
              ) : (
                <div className="space-y-2">
                  {[...actionHistory].reverse().slice(0, 20).map((action) => (
                    <div key={action.id} className="bg-gray-700/50 rounded p-2 text-xs">
                      <div className="flex items-center gap-2">
                        <Terminal size={12} />
                        <span className="font-medium">{action.type}</span>
                        <span className={`ml-auto ${
                          action.status === 'completed' ? 'text-green-400' : 'text-red-400'
                        }`}>
                          {action.status === 'completed' ? '✓' : '✗'}
                        </span>
                      </div>
                      <div className="text-gray-400 mt-1 truncate">
                        {JSON.stringify(action.params)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
