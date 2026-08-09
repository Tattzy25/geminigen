import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { PromptBar } from './components/PromptBar';
import { OutputGallery } from './components/OutputGallery';
import { ShareModal } from './components/ShareModal';
import { SettingsPanel } from './components/SettingsPanel';
import { HistoryDrawer } from './components/HistoryDrawer';
import { DEFAULT_THEME, applyThemeToDOM } from './lib/theme';
import { getShopifyCustomerId } from './lib/shopify';
import { HistoryItem, ThemeConfig, WorkerConfig, WorkerPayload, WorkerResponse } from './types';
import { Settings, History, Wand2, Sparkles, ShieldCheck, RefreshCw, Layers, Zap } from 'lucide-react';

export default function App() {
  // Theme & Worker Configurations
  const [themeConfig, setThemeConfig] = useState<ThemeConfig>(() => {
    const saved = localStorage.getItem('aura_theme_config');
    return saved ? JSON.parse(saved) : DEFAULT_THEME;
  });

  const [workerConfig, setWorkerConfig] = useState<WorkerConfig>(() => {
    const saved = localStorage.getItem('aura_worker_config');
    const parsed = saved ? JSON.parse(saved) : {};
    return {
      url: parsed.url || 'https://api.tattty.com/mcp',
      customerId: parsed.customerId || '',
      sourceId: parsed.sourceId || '',
      negativePrompt: parsed.negativePrompt || '',
      authHeader: parsed.authHeader || '',
      timeoutMs: parsed.timeoutMs || 30000,
      customHeaders: parsed.customHeaders || {},
      mode: parsed.mode || 'proxy',
    };
  });

  // Main UI State
  const [prompt, setPrompt] = useState<string>('');
  const [numOutputs, setNumOutputs] = useState<number>(1);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [url1, setUrl1] = useState<string>('');
  const [url2, setUrl2] = useState<string>('');

  // Response & Payload History
  const [lastPayload, setLastPayload] = useState<WorkerPayload | null>(null);
  const [workerResponse, setWorkerResponse] = useState<WorkerResponse | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>(() => {
    const cid = localStorage.getItem('aura_worker_config') ? JSON.parse(localStorage.getItem('aura_worker_config')!).customerId : null;
    const cidKey = cid ? `aura_history_${cid}` : 'aura_history';
    const saved = localStorage.getItem(cidKey) || localStorage.getItem('aura_history');
    if (!saved) return [];
    try {
      const parsed: HistoryItem[] = JSON.parse(saved);
      // Filter out any hardcoded stock/demo images (e.g. unsplash)
      return parsed.filter((item) => {
        const imgs = item.response?.images || [];
        return !imgs.some((img) => img.url?.includes('unsplash.com') || img.url?.includes('example.com'));
      });
    } catch {
      return [];
    }
  });

  // Drawer / Modals State
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [shareModalImage, setShareModalImage] = useState<string | null>(null);

  // Auto-detect Shopify customer ID on mount if available
  useEffect(() => {
    const shopifyCid = getShopifyCustomerId();
    if (shopifyCid && !workerConfig.customerId) {
      setWorkerConfig((prev) => ({ ...prev, customerId: shopifyCid }));
    }
  }, []);

  // Apply theme to DOM document root on load or edit
  useEffect(() => {
    applyThemeToDOM(themeConfig);
    localStorage.setItem('aura_theme_config', JSON.stringify(themeConfig));
  }, [themeConfig]);

  useEffect(() => {
    localStorage.setItem('aura_worker_config', JSON.stringify(workerConfig));
  }, [workerConfig]);

  useEffect(() => {
    const key = workerConfig.customerId ? `aura_history_${workerConfig.customerId}` : 'aura_history';
    localStorage.setItem(key, JSON.stringify(history));
    localStorage.setItem('aura_history', JSON.stringify(history));
  }, [history, workerConfig.customerId]);

  // Main Worker Call Handler
  const handleCallWorker = async () => {
    if (!prompt.trim() || isProcessing) return;

    setIsProcessing(true);

    const shopifyCid = getShopifyCustomerId();
    const activeCustomerId = workerConfig.customerId || shopifyCid || '';
    const activeSourceId = workerConfig.sourceId || '';
    const activeNegativePrompt = workerConfig.negativePrompt || '';

    // Create arguments conditionally so we don't send empty hardcoded fields if user cleared them
    const args: any = {
      prompt: prompt.trim(),
    };
    if (activeCustomerId) args.customer_id = activeCustomerId;
    if (activeNegativePrompt) args.negative_prompt = activeNegativePrompt;
    if (activeSourceId) args.source_id = activeSourceId;
    if (url1) args.upload_url = url1;
    if (numOutputs) args.output = Number(numOutputs);

    const mcpPayload = {
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: {
        name: "generate",
        arguments: args
      }
    };

    setLastPayload(mcpPayload as any);

    try {
      const targetUrl = workerConfig.url || 'https://api.tattty.com/mcp';
      
      console.log('--- OUTGOING CALL TO BACKEND ---');
      console.log('Target URL:', targetUrl);
      console.log('Exact Payload:', JSON.stringify(mcpPayload, null, 2));
      console.log('--------------------------------');

      const response = await fetch('/api/worker-proxy', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          targetUrl: targetUrl,
          payload: mcpPayload
        }),
      });

      const rawText = await response.text();
      let rawData;
      try {
        rawData = JSON.parse(rawText);
      } catch (e) {
        // Handle Server-Sent Events format if present
        const dataMatch = rawText.match(/data:\s*({.*})/);
        if (dataMatch && dataMatch[1]) {
          try {
            rawData = JSON.parse(dataMatch[1]);
          } catch (e2) {
            rawData = { error: rawText, status: 'error' };
          }
        } else {
          rawData = { error: rawText, status: 'error' };
        }
      }
      
      let data: any = rawData;
      if (rawData && rawData.result && rawData.result.content && rawData.result.content[0]) {
        try {
          data = JSON.parse(rawData.result.content[0].text);
        } catch (e) {
          data = rawData.result;
        }
      } else if (rawData && rawData.result) {
        data = rawData.result;
      }

      // Extract image URLs from any candidate property in response for the Gallery to display
      let rawImagesList: any[] = [];
      if (data && Array.isArray(data.images) && data.images.length > 0) {
        rawImagesList = data.images;
      } else if (data && Array.isArray(data.output) && data.output.length > 0) {
        rawImagesList = data.output;
      } else if (data && Array.isArray(data.result) && data.result.length > 0) {
        rawImagesList = data.result;
      } else if (data && Array.isArray(data.data) && data.data.length > 0) {
        rawImagesList = data.data;
      } else if (data) {
        const candidates = [
          data.image_url_1, data.image_url_2, data.image_url_3, data.image_url_4,
          data.image_url, data.url, data.image, data.result, data.output, data.data,
        ].filter((val) => typeof val === 'string' && val.trim().length > 0);
        if (candidates.length > 0) rawImagesList = candidates;
      }

      const formattedImages = rawImagesList
        .map((item: any, idx: number) => {
          if (typeof item === 'string') {
            return {
              id: `img_${Date.now()}_${idx + 1}`,
              url: item,
              caption: prompt.trim() || 'Generated Output',
              width: 1024,
              height: 1024,
              format: 'png',
            };
          } else if (item && typeof item === 'object') {
            const finalUrl = item.url || item.image_url || item.src || item.link || '';
            if (!finalUrl) return null;
            return {
              id: item.id || `img_${Date.now()}_${idx + 1}`,
              url: finalUrl,
              caption: item.caption || prompt.trim() || 'Generated Output',
              width: item.width || 1024,
              height: item.height || 1024,
              format: item.format || 'png',
            };
          }
          return null;
        })
        .filter((item: any) => item && item.url);

      // Extract error message cleanly whether it's a string or nested object
      let parsedError = data?.error;
      if (typeof parsedError === 'object' && parsedError !== null) {
        parsedError = parsedError.message || JSON.stringify(parsedError);
      } else if (!parsedError && data?.content && Array.isArray(data.content) && data.content[0]?.text) {
          // If the payload succeeded in parsing the text content response but it has no images, show it as text
          if (formattedImages.length === 0) {
              parsedError = data.content[0].text;
          }
      } else if (!parsedError) {
        parsedError = data?.message || (!response.ok ? rawText || response.statusText : undefined);
      }

      // Do not assume failure just because formattedImages is empty.
      // Do not assume success just because HTTP is 200. Let the backend payload speak.
      const finalResponse: WorkerResponse = {
        ...data,
        status: data?.status || (!response.ok ? 'error' : 'success'),
        images: formattedImages,
        error: parsedError,
        execution_time_ms: data?.execution_time_ms || 1000,
      };
      
      setWorkerResponse(finalResponse);

      // Save to History only if it has images
      if (formattedImages.length > 0) {
        const historyEntry: HistoryItem = {
          id: `hist_${Date.now()}`,
          timestamp: Date.now(),
          prompt: prompt.trim(),
          response: finalResponse,
          workerUrl: workerConfig.url || 'https://api.tattty.com/mcp',
          executionTimeMs: finalResponse.execution_time_ms || 1000,
        };
        setHistory((prev) => [historyEntry, ...prev.slice(0, 19)]);
      }

      if (formattedImages.length > 0) {
        // Confetti celebratory effect
        confetti({
          particleCount: 40,
          spread: 60,
          origin: { y: 0.7 },
          colors: ['#8b5cf6', '#06b6d4', '#10b981'],
        });
      }
    } catch (err: any) {
      console.error('Error calling worker:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  // Restore previous item from history
  const handleSelectHistory = (item: HistoryItem) => {
    setPrompt(item.prompt);
    setWorkerResponse(item.response);
  };

  return (
    <div className="min-h-screen flex flex-col font-sans bg-white dark:bg-neutral-950 text-black dark:text-white transition-colors duration-300 pb-12 relative overflow-x-hidden">
      {/* Dynamic Background Image Canvas Layer */}
      {themeConfig.backgroundImage && (
        <div
          className="fixed inset-0 pointer-events-none z-0 transition-all duration-300 overflow-hidden"
          style={{
            backgroundImage: `url("${themeConfig.backgroundImage}")`,
            backgroundSize:
              themeConfig.bgImageSize === 'tile'
                ? '240px 240px'
                : themeConfig.bgImageSize || 'cover',
            backgroundRepeat:
              themeConfig.bgImageSize === 'tile' ? 'repeat' : 'no-repeat',
            backgroundPosition: 'center',
            opacity: themeConfig.bgImageOpacity ?? 0.3,
            filter: `blur(${themeConfig.bgImageBlur || 0}px)`,
          }}
        />
      )}

      {/* Background Overlay Mask Filter */}
      {themeConfig.backgroundImage && themeConfig.bgImageOverlay === 'grid-mesh' && (
        <div className="fixed inset-0 pointer-events-none z-0 bg-grid-mesh-pattern opacity-40" />
      )}
      {themeConfig.backgroundImage && themeConfig.bgImageOverlay === 'dark-vignette' && (
        <div className="fixed inset-0 pointer-events-none z-0 bg-radial from-transparent via-black/40 to-black/80" />
      )}
      {themeConfig.backgroundImage && themeConfig.bgImageOverlay === 'white-mist' && (
        <div className="fixed inset-0 pointer-events-none z-0 bg-white/40 backdrop-blur-[2px]" />
      )}

      {/* Main Content Area */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-2 sm:px-4 pt-4 space-y-4 relative z-10">
        {/* Natural Language Prompt & Configuration Controls */}
        <PromptBar
          prompt={prompt}
          onPromptChange={setPrompt}
          negativePrompt={workerConfig.negativePrompt}
          onNegativePromptChange={(val) => setWorkerConfig((prev) => ({ ...prev, negativePrompt: val }))}
          onSubmit={handleCallWorker}
          isProcessing={isProcessing}
          numOutputs={numOutputs}
          onNumOutputsChange={setNumOutputs}
          onOpenSettings={() => setShowSettings(true)}
          onOpenHistory={() => setShowHistory(true)}
          url1={url1}
          onUrl1Change={setUrl1}
          url2={url2}
          onUrl2Change={setUrl2}
        />

        <div className="text-center text-sm text-black bg-white border border-black rounded-[20px] mt-6 mb-2 p-4 max-w-4xl mx-auto">
          You are welcome to use our complimentary file and folder converter below to upload. Your files are automatically deleted from our servers after 2 hours for complete privacy. We Are very very sorry our developer which is Gemini doesn't know how to create a image uploader so we had to do it this way we apologize for the inconvenience it's still in learning process after three years of being very well known for a trillion dollar company we apologize that's our developer for now.
        </div>
        <iframe src="https://uploadurl-production.up.railway.app/" width="100%" height="210" frameBorder="0" className="bg-white border border-black rounded-[20px]"></iframe>

        {/* Generation Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 py-4 px-4 max-w-4xl mx-auto w-full bg-white border border-black rounded-[20px] font-bold text-xl leading-6 text-black mt-2">
          {/* Output Count (1x, 2x, 3x, 4x) */}
          <div className="flex items-center gap-2">
            <span className="bg-white text-black text-sm font-medium flex items-center gap-1">
              <Layers className="w-4 h-4 text-black dark:text-white" />
              Image Count:
            </span>
            <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-black pl-1 w-[200px] h-[50px] justify-between">
              {[1, 2, 3, 4].map((num) => (
                <button
                  key={num}
                  onClick={() => setNumOutputs(num)}
                  className={`flex items-center justify-center w-[45px] h-[30px] rounded-md text-xs font-mono transition-colors cursor-pointer border border-black ${
                    numOutputs === num
                      ? 'bg-black text-white font-bold shadow-sm'
                      : 'bg-white text-black font-medium hover:bg-neutral-100'
                  }`}
                >
                  {num}x
                </button>
              ))}
            </div>
          </div>

          {/* Generate Button */}
          <button
            onClick={handleCallWorker}
            disabled={!prompt.trim() || isProcessing}
            className={`w-[201px] h-[40px] text-[24px] rounded-lg bg-black text-white border border-black font-bold tracking-wider uppercase inline-flex items-center justify-center gap-2 shadow-sm transition-all group ${
              !prompt.trim() || isProcessing
                ? 'cursor-not-allowed opacity-70'
                : 'cursor-pointer hover:bg-white hover:text-black'
            }`}
          >
            {isProcessing ? (
              <>
                <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                <span>PROCESSING...</span>
              </>
            ) : (
              <>
                <Zap className="w-4 h-4 fill-current text-current" />
                <span>GENERATE</span>
              </>
            )}
          </button>
        </div>

        {/* Output Gallery & Live Processing Visualizer */}
        <OutputGallery
          response={workerResponse}
          isProcessing={isProcessing}
          onOpenShare={(img) => setShareModalImage(img)}
          onClear={() => setWorkerResponse(null)}
          onOpenHistory={() => setShowHistory(true)}
          onEdit={(imgUrl) => {
            setUrl1(imgUrl);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      </main>

      {/* Separate Settings Panel (Floating Modal Drawer) */}
      <SettingsPanel
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        themeConfig={themeConfig}
        onUpdateTheme={setThemeConfig}
        workerConfig={workerConfig}
        onUpdateWorker={setWorkerConfig}
        onResetTheme={() => setThemeConfig(DEFAULT_THEME)}
      />

      {/* Execution History Drawer */}
      <HistoryDrawer
        isOpen={showHistory}
        onClose={() => setShowHistory(false)}
        history={history}
        onSelectHistory={handleSelectHistory}
        onClearHistory={() => setHistory([])}
        customerId={workerConfig.customerId}
      />

      {/* Share Modal */}
      {shareModalImage && (
        <ShareModal
          imageUrl={shareModalImage}
          onClose={() => setShareModalImage(null)}
        />
      )}
    </div>
  );
}
