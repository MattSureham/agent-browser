import React, { forwardRef } from 'react';
import { useBrowserStore } from '../store/browserStore';
import { Loader2 } from 'lucide-react';

export const BrowserFrame = forwardRef<HTMLIFrameElement>((_, ref) => {
  const { currentUrl, isLoading, setLoading, setPageTitle } = useBrowserStore();

  const handleLoad = () => {
    setLoading(false);
    
    const frame = ref as React.RefObject<HTMLIFrameElement>;
    if (frame?.current?.contentWindow) {
      try {
        const title = frame.current.contentWindow.document.title;
        setPageTitle(title);
      } catch {
        // Cross-origin restrictions
      }
    }
  };

  const handleError = () => {
    setLoading(false);
  };

  // Add proxy for cross-origin handling
  const proxiedUrl = currentUrl.startsWith('http') 
    ? `/api/proxy?url=${encodeURIComponent(currentUrl)}`
    : currentUrl;

  return (
    <div className="relative w-full h-full bg-white">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 z-10">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      )}
      
      <iframe
        ref={ref}
        src={proxiedUrl}
        className="browser-frame"
        onLoad={handleLoad}
        onError={handleError}
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-top-navigation"
        title="Browser"
      />
    </div>
  );
});
