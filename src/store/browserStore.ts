import { create } from 'zustand';
import type { 
  LLMConfig, 
  ChatMessage, 
  BrowserAction, 
  PageSnapshot,
  ConnectionStatus,
  ElementInfo
} from '../types';

interface BrowserState {
  // Navigation
  currentUrl: string;
  navigationHistory: string[];
  canGoBack: boolean;
  canGoForward: boolean;
  
  // Browser frame
  isLoading: boolean;
  pageTitle: string;
  
  // Sidebar
  isSidebarOpen: boolean;
  sidebarWidth: number;
  
  // AI / LLM
  llmConfig: LLMConfig | null;
  connectionStatus: ConnectionStatus;
  isProcessing: boolean;
  
  // Chat
  messages: ChatMessage[];
  
  // Actions
  pendingActions: BrowserAction[];
  actionHistory: BrowserAction[];
  
  // Vision
  lastSnapshot: PageSnapshot | null;
  highlightElement: ElementInfo | null;
  simulatedCursor: { x: number; y: number; visible: boolean } | null;
  
  // Actions
  setUrl: (url: string) => void;
  navigateTo: (url: string) => void;
  goBack: () => void;
  goForward: () => void;
  setLoading: (loading: boolean) => void;
  setPageTitle: (title: string) => void;
  
  toggleSidebar: () => void;
  setSidebarWidth: (width: number) => void;
  
  setLLMConfig: (config: LLMConfig) => void;
  setConnectionStatus: (status: ConnectionStatus) => void;
  setProcessing: (processing: boolean) => void;
  
  addMessage: (message: ChatMessage) => void;
  updateMessage: (id: string, updates: Partial<ChatMessage>) => void;
  clearMessages: () => void;
  
  addAction: (action: BrowserAction) => void;
  updateAction: (id: string, updates: Partial<BrowserAction>) => void;
  completeAction: (id: string, result: any) => void;
  failAction: (id: string, error: string) => void;
  
  setSnapshot: (snapshot: PageSnapshot) => void;
  setHighlightElement: (element: ElementInfo | null) => void;
  setSimulatedCursor: (cursor: { x: number; y: number; visible: boolean } | null) => void;
}

export const useBrowserStore = create<BrowserState>((set, get) => ({
  // Initial state
  currentUrl: 'https://example.com',
  navigationHistory: [],
  canGoBack: false,
  canGoForward: false,
  isLoading: false,
  pageTitle: '',
  isSidebarOpen: true,
  sidebarWidth: 380,
  llmConfig: null,
  connectionStatus: 'disconnected',
  isProcessing: false,
  messages: [],
  pendingActions: [],
  actionHistory: [],
  lastSnapshot: null,
  highlightElement: null,
  simulatedCursor: null,

  // Navigation actions
  setUrl: (url) => set({ currentUrl: url }),
  
  navigateTo: (url) => {
    const state = get();
    const newHistory = [...state.navigationHistory, state.currentUrl];
    set({ 
      currentUrl: url,
      navigationHistory: newHistory,
      canGoBack: newHistory.length > 0,
      canGoForward: false,
      isLoading: true 
    });
  },
  
  goBack: () => {
    const state = get();
    if (state.navigationHistory.length > 0) {
      const prevUrl = state.navigationHistory[state.navigationHistory.length - 1];
      const newHistory = state.navigationHistory.slice(0, -1);
      set({
        currentUrl: prevUrl,
        navigationHistory: newHistory,
        canGoBack: newHistory.length > 0,
        canGoForward: true,
        isLoading: true
      });
    }
  },
  
  goForward: () => {
    // Simplified - would need forward history stack in real implementation
    set({ canGoForward: false });
  },
  
  setLoading: (loading) => set({ isLoading: loading }),
  setPageTitle: (title) => set({ pageTitle: title }),
  
  // Sidebar actions
  toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
  setSidebarWidth: (width) => set({ sidebarWidth: Math.max(280, Math.min(600, width)) }),
  
  // LLM actions
  setLLMConfig: (config) => set({ llmConfig: config }),
  setConnectionStatus: (status) => set({ connectionStatus: status }),
  setProcessing: (processing) => set({ isProcessing: processing }),
  
  // Chat actions
  addMessage: (message) => set((state) => ({ 
    messages: [...state.messages, message] 
  })),
  
  updateMessage: (id, updates) => set((state) => ({
    messages: state.messages.map(m => 
      m.id === id ? { ...m, ...updates } : m
    )
  })),
  
  clearMessages: () => set({ messages: [] }),
  
  // Action actions
  addAction: (action) => set((state) => ({
    pendingActions: [...state.pendingActions, action]
  })),
  
  updateAction: (id, updates) => set((state) => ({
    pendingActions: state.pendingActions.map(a =>
      a.id === id ? { ...a, ...updates } : a
    )
  })),
  
  completeAction: (id, result) => set((state) => {
    const action = state.pendingActions.find(a => a.id === id);
    if (!action) return state;
    return {
      pendingActions: state.pendingActions.filter(a => a.id !== id),
      actionHistory: [...state.actionHistory, { ...action, status: 'completed' as const, result }]
    };
  }),
  
  failAction: (id, error) => set((state) => {
    const action = state.pendingActions.find(a => a.id === id);
    if (!action) return state;
    return {
      pendingActions: state.pendingActions.filter(a => a.id !== id),
      actionHistory: [...state.actionHistory, { ...action, status: 'failed' as const, result: error }]
    };
  }),
  
  // Vision actions
  setSnapshot: (snapshot) => set({ lastSnapshot: snapshot }),
  setHighlightElement: (element) => set({ highlightElement: element }),
  setSimulatedCursor: (cursor) => set({ simulatedCursor: cursor }),
}));
