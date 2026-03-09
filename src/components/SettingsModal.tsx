import React, { useState, useEffect } from 'react';
import { SUPPORTED_PROVIDERS, PROVIDER_MODELS } from '../services/llm';
import type { LLMConfig } from '../types';
import { X, Check, Eye, EyeOff } from 'lucide-react';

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

  const providerInfo = SUPPORTED_PROVIDERS.find(p => p.id === provider);
  const models = PROVIDER_MODELS[provider] || [];

  useEffect(() => {
    if (models.length > 0 && !model) {
      setModel(models[0]);
    }
  }, [provider, models]);

  const handleSave = () => {
    onSave({
      provider,
      model,
      apiKey,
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
      const { LLMClient } = await import('../services/llm');
      const client = new LLMClient({
        provider,
        model,
        apiKey,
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
    } catch (error) {
      setTestResult({
        success: false,
        message: `✗ ${error}`
      });
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-xl w-full max-w-lg mx-4 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <h2 className="text-lg font-semibold">Settings</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-700 rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4">
          {/* Provider Selection */}
          <div>
            <label className="block text-sm text-gray-400 mb-1">Provider</label>
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
            >
              {SUPPORTED_PROVIDERS.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} {p.supportsVision && '👁'}
                </option>
              ))}
            </select>
            
            {providerInfo && (
              <div className="flex gap-2 mt-2 text-xs text-gray-400">
                {providerInfo.supportsVision && <span className="bg-green-900/50 text-green-400 px-2 py-0.5 rounded">Vision</span>}
                {providerInfo.supportsStreaming && <span className="bg-blue-900/50 text-blue-400 px-2 py-0.5 rounded">Streaming</span>}
              </div>
            )}
          </div>

          {/* Model Selection */}
          <div>
            <label className="block text-sm text-gray-400 mb-1">Model</label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
            >
              {models.map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          {/* API Key */}
          {providerInfo?.apiKeyRequired && (
            <div>
              <label className="block text-sm text-gray-400 mb-1">API Key</label>
              <div className="relative">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="sk-..."
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 pr-10 focus:outline-none focus:border-blue-500"
                />
                <button
                  onClick={() => setShowKey(!showKey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                >
                  {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
          )}

          {/* Base URL (for custom/ollama) */}
          {(provider === 'ollama' || provider === 'custom') && (
            <div>
              <label className="block text-sm text-gray-400 mb-1">Base URL</label>
              <input
                type="text"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder={provider === 'ollama' ? 'http://localhost:11434/v1' : 'https://api.example.com/v1'}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
              />
            </div>
          )}

          {/* Advanced Settings */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Temperature</label>
              <input
                type="number"
                min="0"
                max="2"
                step="0.1"
                value={temperature}
                onChange={(e) => setTemperature(parseFloat(e.target.value))}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
              />
            </div>
            
            <div>
              <label className="block text-sm text-gray-400 mb-1">Max Tokens</label>
              <input
                type="number"
                min="1"
                max="8192"
                step="1"
                value={maxTokens}
                onChange={(e) => setMaxTokens(parseInt(e.target.value))}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Test Result */}
          {testResult && (
            <div className={`p-3 rounded-lg text-sm ${
              testResult.success ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'
            }`}>
              {testResult.message}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-between p-4 border-t border-gray-700">
          <button
            onClick={handleTest}
            disabled={isTesting || (providerInfo?.apiKeyRequired && !apiKey)}
            className="px-4 py-2 text-sm bg-gray-700 hover:bg-gray-600 rounded-lg disabled:opacity-50 transition-colors"
          >
            {isTesting ? 'Testing...' : 'Test Connection'}
          </button>
          
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm hover:bg-gray-700 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={!model || (providerInfo?.apiKeyRequired && !apiKey)}
              className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50 transition-colors flex items-center gap-2"
            >
              <Check size={16} />
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
