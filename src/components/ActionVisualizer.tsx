import React, { useState } from 'react';
import { useBrowserStore } from '../store/browserStore';
import type { BrowserAction } from '../types';
import { 
  MousePointer, 
  Type, 
  Keyboard, 
  Scroll, 
  Camera, 
  Clock, 
  Globe, 
  Move,
  CheckCircle2,
  XCircle,
  Loader2,
  Terminal
} from 'lucide-react';

interface ActionVisualizerProps {
  action: BrowserAction;
  isHighlighted?: boolean;
}

const ACTION_ICONS: Record<string, React.ElementType> = {
  navigate: Globe,
  click: MousePointer,
  clickElement: MousePointer,
  type: Type,
  typeInto: Type,
  press: Keyboard,
  scroll: Scroll,
  screenshot: Camera,
  wait: Clock,
  hover: Move,
};

const ACTION_COLORS: Record<string, string> = {
  pending: 'bg-gray-700 border-gray-600 text-gray-400',
  executing: 'bg-blue-900/30 border-blue-500 text-blue-400 animate-pulse',
  completed: 'bg-green-900/30 border-green-500 text-green-400',
  failed: 'bg-red-900/30 border-red-500 text-red-400',
};

export const ActionCard: React.FC<ActionVisualizerProps> = ({ action, isHighlighted }) => {
  const Icon = ACTION_ICONS[action.type] || Terminal;
  const colorClass = ACTION_COLORS[action.status];

  const getActionDescription = () => {
    switch (action.type) {
      case 'navigate':
        return `Navigate to ${action.params.url}`;
      case 'click':
        return `Click at (${action.params.x}, ${action.params.y})`;
      case 'clickElement':
        return `Click element "${action.params.selector || action.params.elementId}"`;
      case 'type':
        return `Type "${action.params.text?.slice(0, 30)}${action.params.text?.length > 30 ? '...' : ''}"`;
      case 'typeInto':
        return `Type into "${action.params.selector}"`;
      case 'press':
        return `Press key "${action.params.key}"`;
      case 'scroll':
        return `Scroll ${action.params.direction}`;
      case 'screenshot':
        return 'Capture screenshot';
      case 'wait':
        return `Wait ${action.params.ms}ms`;
      case 'hover':
        return `Hover at (${action.params.x}, ${action.params.y})`;
      default:
        return `${action.type}`;
    }
  };

  return (
    <div 
      className={`p-3 rounded-lg border ${colorClass} transition-all ${
        isHighlighted ? 'ring-2 ring-offset-2 ring-offset-gray-800 ring-blue-500 scale-105' : ''
      }`}
    >
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg ${
          action.status === 'executing' ? 'bg-blue-500/20' : 'bg-gray-800'
        }`}>
          {action.status === 'executing' ? (
            <Loader2 size={18} className="animate-spin" />
          ) : action.status === 'completed' ? (
            <CheckCircle2 size={18} />
          ) : action.status === 'failed' ? (
            <XCircle size={18} />
          ) : (
            <Icon size={18} />
          )}
        </div>
        
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm truncate">{getActionDescription()}</p>
          <p className="text-xs opacity-60">
            {new Date(action.timestamp).toLocaleTimeString()}
          </p>
        </div>

        <div className="text-xs opacity-50">
          {action.status === 'pending' && 'Queued'}
          {action.status === 'executing' && 'Running'}
          {action.status === 'completed' && 'Done'}
          {action.status === 'failed' && 'Failed'}
        </div>
      </div>
      
      {action.result && action.status === 'failed' && (
        <div className="mt-2 p-2 bg-red-950/50 rounded text-xs text-red-300">
          {typeof action.result === 'string' ? action.result : JSON.stringify(action.result)}
        </div>
      )}
    </div>
  );
};

export const ActionOverlay: React.FC = () => {
  const { pendingActions, simulatedCursor, highlightElement } = useBrowserStore();
  const currentAction = pendingActions.find(a => a.status === 'executing');

  if (!currentAction && !simulatedCursor?.visible) return null;

  return (
    <>
      {/* Action indicator */}
      {currentAction && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50">
          <div className="bg-gray-900/90 backdrop-blur-sm border border-blue-500/50 rounded-full px-4 py-2 flex items-center gap-2 shadow-lg animate-in fade-in slide-in-from-top-2">
            <Loader2 size={16} className="animate-spin text-blue-400" />
            <span className="text-sm font-medium text-blue-100">
              {currentAction.type === 'navigate' && 'Navigating...'}
              {currentAction.type === 'click' && 'Clicking...'}
              {currentAction.type === 'type' && 'Typing...'}
              {currentAction.type === 'scroll' && 'Scrolling...'}
              {!['navigate', 'click', 'type', 'scroll'].includes(currentAction.type) && `${currentAction.type}...`}
            </span>
          </div>
        </div>
      )}

      {/* Simulated cursor */}
      {simulatedCursor?.visible && (
        <div
          className="fixed w-6 h-6 pointer-events-none z-50 transition-all duration-200"
          style={{ 
            left: simulatedCursor.x, 
            top: simulatedCursor.y,
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="relative">
            <MousePointer 
              size={24} 
              className="text-blue-400 drop-shadow-lg fill-blue-400/20" 
              style={{ transform: 'rotate(-15deg)' }}
            />
            <div className="absolute -bottom-1 -right-1 w-2 h-2 bg-blue-400 rounded-full animate-ping" />
          </div>
        </div>
      )}

      {/* Element highlight */}
      {highlightElement && (
        <div
          className="fixed pointer-events-none z-40 border-2 border-blue-400 bg-blue-400/10 rounded-lg transition-all duration-300"
          style={{
            left: highlightElement.bounds.x,
            top: highlightElement.bounds.y,
            width: highlightElement.bounds.width,
            height: highlightElement.bounds.height,
          }}
        >
          <div className="absolute -top-6 left-0 bg-blue-500 text-white text-xs px-2 py-0.5 rounded">
            {highlightElement.tagName}
            {highlightElement.text && ` · ${highlightElement.text.slice(0, 20)}`}
          </div>
        </div>
      )}
    </>
  );
};

export const ActionTimeline: React.FC = () => {
  const { pendingActions, actionHistory } = useBrowserStore();
  const [showAll, setShowAll] = useState(false);

  const allActions = [...actionHistory, ...pendingActions];
  const displayActions = showAll ? allActions : allActions.slice(-10);

  if (allActions.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <Terminal size={48} className="mx-auto mb-4 opacity-30" />
        <p>No actions yet</p>
        <p className="text-sm mt-1">Start a task to see actions here</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {displayActions.map((action) => (
        <ActionCard 
          key={action.id} 
          action={action} 
          isHighlighted={action.status === 'executing'}
        />
      ))}
      
      {allActions.length > 10 && !showAll && (
        <button
          onClick={() => setShowAll(true)}
          className="w-full py-2 text-sm text-gray-400 hover:text-white transition-colors"
        >
          Show {allActions.length - 10} more actions
        </button>
      )}
    </div>
  );
};
