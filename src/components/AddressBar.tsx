import React, { useState } from 'react';
import { useBrowserStore } from '../store/browserStore';
import { ArrowLeft, ArrowRight, RefreshCw, Globe } from 'lucide-react';

export const AddressBar: React.FC = () => {
  const { 
    currentUrl, 
    navigateTo, 
    goBack, 
    goForward, 
    canGoBack, 
    canGoForward,
    isLoading 
  } = useBrowserStore();
  
  const [inputUrl, setInputUrl] = useState(currentUrl);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let url = inputUrl.trim();
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = `https://${url}`;
    }
    navigateTo(url);
  };

  const handleRefresh = () => {
    navigateTo(currentUrl);
  };

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-1">
        <button
          onClick={goBack}
          disabled={!canGoBack}
          className="p-1.5 rounded-md hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <ArrowLeft size={16} />
        </button>
        <button
          onClick={goForward}
          disabled={!canGoForward}
          className="p-1.5 rounded-md hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <ArrowRight size={16} />
        </button>
        <button
          onClick={handleRefresh}
          disabled={isLoading}
          className="p-1.5 rounded-md hover:bg-gray-700 disabled:opacity-50 transition-colors"
        >
          <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex-1">
        <div className="relative flex items-center">
          <Globe className="absolute left-3 text-gray-400" size={16} />
          <input
            type="text"
            value={inputUrl}
            onChange={(e) => setInputUrl(e.target.value)}
            onFocus={() => setInputUrl(currentUrl)}
            placeholder="Enter URL or search..."
            className="w-full pl-10 pr-4 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />
        </div>
      </form>
    </div>
  );
};
