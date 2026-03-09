import React, { useState, useEffect } from 'react';
import { 
  SUPPORTED_PROVIDERS, 
  PROVIDER_MODELS, 
  LLMClient,
  LocalServerInfo,
  RECOMMENDED_LOCAL_VISION_MODELS,
  LOCAL_SERVERS
} from '../services/llm';
import type { LLMConfig } from '../types';
import { X, Check, Eye, EyeOff, RefreshCw, Server, AlertCircle } from 'lucide-react';

interface SettingsModalProps {
  config: LLMConfig | null;
  onSave: (config: LLMConfig) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ config, onSave, onClose }) => {
  const [provider, setProvider] = useState(config?.provider || 'openai');
  const [model, setModel] = useState(config?.model || '');
  const [apiKey, setApiKey] = useState(config?.apiKey || '');
  const [baseUrl, setBaseUrl] = useState(config?.baseUrl || '');
  const [temperature, setTemperature] = useState(config?.temperature ?? 0.7);
  const [maxTokens, setMaxTokens] = useState(config?.maxTokens ?? 4096);
  const [showKey, setShowKey] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  
  const [localServers, setLocalServers] = useState<LocalServerInfo[]>([]);
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [isLoadingModels, setIsLoadingModels] = useState(false);

  const providerInfo = SUPPORTED_PROVIDERS.find(p => p.id === provider);
  const models = PROVIDER_MODELS[provider] || [];
  const isLocalProvider = ['ollama', 'lmstudio', 'textgen', 'custom'].includes(provider);

  useEffect(() => {
    discoverServers();
  }, []);

  useEffect(() => {
    if (LOCAL_SERVERS[provider]) {
      setBaseUrl(LOCAL_SERVERS[provider].url);
    }
    setModel('');
    setAvailableModels([]);
  }, [provider]);

  useEffect(() => {
    if (isLocalProvider && baseUrl) {
      loadLocalModels();
    }
  }, [baseUrl, isLocalProvider]);

  const discoverServers = async () => {
    setIsDiscovering(true);
    const servers = await LLMClient.discoverLocalServers();
    setLocalServers(servers);
    setIsDiscovering(false);
  };

  const loadLocalModels = async () => {
    if (!isLocalProvider) return;
    setIsLoadingModels(true);
    try {
      const models = await LLMClient.getLocalModels(provider, baseUrl);
      setAvailableModels(models);
      if (models.length > 0 && !model) {
        setModel(models[0]);
      }
    } finally {
      setIsLoadingModels(false);
    }
  };

  useEffect(() => {
    if (models.length > 0 && !model) {
      setModel(models[0]);
    }
  }, [provider, models, model]);

  const handleSave = () => {
    onSave({
      provider,
      model,
      apiKey: apiKey || 'local',
      baseUrl: baseUrl || undefined,
      temperature,
      maxTokens,
    });
    onClose();
  };

  const handleTest = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const client = new LLMClient({
        provider,
        model,
        apiKey: apiKey || 'local',
        baseUrl: baseUrl || undefined,
      });
      const response = await client.chat([{
        role: 'user',
        content: 'Say "Connection successful!" and nothing else.'
      }]);
      setTestResult({
        success: true,
        message: `✓ ${response.content.slice(0, 100)}`
      });
    } catch (error: any) {
      setTestResult({
        success: false,
        message: `✗ ${error.message || error}`
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleQuickSetup = (serverType: string) => {
    setProvider(serverType);
    if (LOCAL_SERVERS[serverType]) {
      setBaseUrl(LOCAL_SERVERS[serverType].url);
    }
  };

  const getServerStatusColor = (status: string) => {
    switch (status) {
      case 'online': return 'text-green-400 bg-green-900/30';
      case 'checking': return 'text-yellow-400 bg-yellow-900/30';
      default: return 'text-red-400 bg-red-900/30';
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-xl w-full max-w-2xl mx-4 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b border-gray-700 sticky top-0 bg-gray-800">
          <h2 className="text-lg font-semibold">Settings</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-700 rounded-lg">
            <X size={20} />
          </button>
        </div>

        <div className="p-4 space-y-6">
          <div className="bg-gray-700/50 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Server size={18} className="text-blue-400" />
                <h3 className="font-medium">Local AI Servers</h3>
              </div>
              <button
                onClick={discoverServers}
                disabled={isDiscovering}
                className="text-xs flex items-center gap-1 text-blue-400 hover:text-blue-300 disabled:opacity-50"
              >
                <RefreshCw size={12} className={isDiscovering ? 'animate-spin' : ''} />
                {isDiscovering ? 'Scanning...' : 'Refresh'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {localServers.map((server) => (
                <button
                  key={server.name}
                  onClick={() => server.status === 'online' && handleQuickSetup(server.name)}
                  disabled={server.status !== 'online'}
                  className={`p-3 rounded-lg text-left text-sm transition-all ${
                    server.status === 'online' ? 'hover:bg-gray-600 cursor-pointer' : 'opacity-50 cursor-not-allowed'
                  } ${provider === server.name ? 'ring-2 ring-blue-500' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium capitalize">{server.name}</span>
                    <span className={`text-xs px-2 py-0.5 rounded ${getServerStatusColor(server.status)}`}>
                      {server.status === 'online' ? 'Online' : 'Offline'}
                    </span>
                  </div>
                  <div className="text-xs text-gray-400 mt-1">{server.url}</div>
                  {server.models && server.models.length > 0 && (
                    <div className="text-xs text-green-400 mt-1">{server.models.length} models</div>
                  )}
                  {server.error && server.status === 'offline' && (
                    <div className="text-xs text-red-400 mt-1">{server.error}</div>
                  )}
                </button>
              ))}
            </div>

            {localServers.every(s => s.status === 'offline') && !isDiscovering && (
              <div className="mt-4 p-3 bg-amber-900/30 rounded-lg text-sm text-amber-200">
                <div className="flex items-start gap-2">
                  <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-medium">No local servers detected</p>
                    <ul className="mt-2 space-y-1 text-xs text-amber-300/80">
                      <li>• Ollama: Run 'ollama serve'</li>
                      <li>• LM Studio: Start local server in settings</li>
                      <li>• TextGen: Enable API in settings</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-2">Provider</label>
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2"
            >
              <optgroup label="Cloud APIs">
                {SUPPORTED_PROVIDERS.filter(p => !['ollama', 'lmstudio', 'textgen', 'custom'].includes(p.id)).map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </optgroup>
              <optgroup label="Local / Self-Hosted">
                {SUPPORTED_PROVIDERS.filter(p => ['ollama', 'lmstudio', 'textgen', 'custom'].includes(p.id)).map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </optgroup>
            </select>
            {providerInfo && (
              <div className="flex gap-2 mt-2 text-xs text-gray-400">
                {providerInfo.supportsVision && <span className="bg-green-900/50 text-green-400 px-2 py-0.5 rounded">Vision</span>}
                {providerInfo.supportsStreaming && <span className="bg-blue-900/50 text-blue-400 px-2 py-0.5 rounded">Streaming</span>}
                {isLocalProvider && <span className="bg-purple-900/50 text-purple-400 px-2 py-0.5 rounded">Local</span>}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-2">Model</label>
            {isLocalProvider ? (
              <div className="space-y-2">
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  disabled={isLoadingModels}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 disabled:opacity-50"
                >
                  <option value="">{isLoadingModels ? 'Loading...' : 'Select model'}</option>
                  {availableModels.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
                {provider === 'ollama' && (
                  <div className="bg-gray-700/50 rounded-lg p-3 text-sm">
                    <p className="text-gray-400 mb-2">Recommended vision models:</p>
                    <div className="grid grid-cols-2 gap-2">
                      {RECOMMENDED_LOCAL_VISION_MODELS.map((rec) => (
                        <button
                          key={rec.id}
                          onClick={() => setModel(rec.id)}
                          className={`text-left p-2 rounded border ${model === rec.id ? 'border-blue-500 bg-blue-900/20' : 'border-gray-600'}`}
                        >
                          <div className="font-medium">{rec.name}</div>
                          <div className="text-xs text-gray-400">{rec.description}</div>
                        </button>
                      ))}
                    </div>
                    <a href="https://ollama.com/library" target="_blank" rel="noopener" className="text-xs text-blue-400 mt-2 inline-block">
                      Browse all Ollama models
                    </a>
                  </div>
                )}
              </div>
            ) : (
              <select value={model} onChange={(e) => setModel(e.target.value)} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2">
                {models.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            )}
          </div>

          {providerInfo?.apiKeyRequired && !isLocalProvider && (
            <div>
              <label className="block text-sm text-gray-400 mb-2">API Key</label>
              <div className="relative">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="sk-..."
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 pr-10"
                />
                <button onClick={() => setShowKey(!showKey)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                  {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
          )}

          {(isLocalProvider || provider === 'custom') && (
            <div>
              <label className="block text-sm text-gray-400 mb-2">Base URL</label>
              <input
                type="text"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder={provider === 'ollama' ? 'http://localhost:11434/v1' : provider === 'lmstudio' ? 'http://localhost:1234/v1' : 'http://localhost:5000/v1'}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-2">Temperature</label>
              <input type="number" min="0" max="2" step="0.1" value={temperature} onChange={(e) => setTemperature(parseFloat(e.target.value))} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-2">Max Tokens</label>
              <input type="number" min="1" max="8192" value={maxTokens} onChange={(e) => setMaxTokens(parseInt(e.target.value))} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2" />
            </div>
          </div>

          {testResult && (
            <div className={`p-3 rounded-lg text-sm ${testResult.success ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'}`}>
              {testResult.message}
            </div>
          )}
        </div>

        <div className="flex justify-between p-4 border-t border-gray-700 sticky bottom-0 bg-gray-800">
          <button onClick={handleTest} disabled={isTesting || !model} className="px-4 py-2 text-sm bg-gray-700 rounded-lg disabled:opacity-50">
            {isTesting ? 'Testing...' : 'Test Connection'}
          </button>
          <div className="flex gap-2">
            <button onClick={onClose} className="px-4 py-2 text-sm hover:bg-gray-700 rounded-lg">Cancel</button>
            <button onClick={handleSave} disabled={!model} className="px-4 py-2 text-sm bg-blue-600 rounded-lg disabled:opacity-50 flex items-center gap-2">
              <Check size={16} /> Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
