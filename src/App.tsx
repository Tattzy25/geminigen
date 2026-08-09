import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { DropZone } from './components/DropZone';
import { PromptBar } from './components/PromptBar';
import { OutputGallery } from './components/OutputGallery';
import { JsonInspector } from './components/JsonInspector';
import { CompareModal } from './components/CompareModal';
import { ShareModal } from './components/ShareModal';
import { SettingsPanel } from './components/SettingsPanel';
import { HistoryDrawer } from './components/HistoryDrawer';
import { DEFAULT_THEME, applyThemeToDOM } from './lib/theme';
import { getShopifyCustomerId } from './lib/shopify';
import { HistoryItem, ThemeConfig, WorkerConfig, WorkerPayload, WorkerResponse } from './types';
import { convertImageToTatttyUrl } from './utils/imageConverter';
import { Settings, Code2, History, Wand2, Sparkles, ShieldCheck, RefreshCw } from 'lucide-react';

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
      url: parsed.url || 'https://api.tattty.com',
      customerId: parsed.customerId || '8918949199947',
      sourceId: parsed.sourceId || 'Edit_100',
      negativePrompt: parsed.negativePrompt ?? 'blurry, low quality, disoriented, extra human body parts',
      authHeader: parsed.authHeader || '',
      timeoutMs: parsed.timeoutMs || 30000,
      customHeaders: parsed.customHeaders || {},
      mode: parsed.mode || 'proxy',
    };
  });

  // Main UI State
  const [sourceImage, setSourceImage] = useState<string | null>(null);
  const [sourceImages, setSourceImages] = useState<string[]>([]);
  const [isFromPreviousOutput, setIsFromPreviousOutput] = useState<boolean>(false);
  const [prompt, setPrompt] = useState<string>('');
  const [numOutputs, setNumOutputs] = useState<number>(1);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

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
  const [showInspector, setShowInspector] = useState<boolean>(false);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [compareModalImage, setCompareModalImage] = useState<string | null>(null);
  const [shareModalImage, setShareModalImage] = useState<string | null>(null);

  // Smooth Scroll Ref for edit-chaining jump
  const topDropZoneRef = useRef<HTMLDivElement>(null);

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
    const activeSourceId = workerConfig.sourceId || 'Edit_100';
    const activeNegativePrompt =
      workerConfig.negativePrompt ?? 'blurry, low quality, disoriented, extra human body parts';

    const activeRawImages = (sourceImages.length > 0 ? sourceImages : sourceImage ? [sourceImage] : []).slice(0, 2);

    // Convert active images to convert.tattty.com URLs if not already converted
    const activeImages = await Promise.all(
      activeRawImages.map((img) => convertImageToTatttyUrl(img))
    );

    const payload: WorkerPayload = {
      customer_id: activeCustomerId,
      source_id: activeSourceId,
      prompt: prompt.trim(),
      negative_prompt: activeNegativePrompt,
      output: Number(numOutputs), // integer number e.g. 1, 2, 3, 4
      num_outputs: Number(numOutputs),
    };

    // Attach up to 2 image URLs as text strings with upload_1 and upload_2
    if (activeImages.length > 0) {
      if (activeImages[0]) {
        payload.upload_1 = activeImages[0];
        payload.image_url_1 = activeImages[0];
        payload.image = activeImages[0];
        payload.source_image = activeImages[0];
      }
      if (activeImages[1]) {
        payload.upload_2 = activeImages[1];
        payload.image_url_2 = activeImages[1];
      }

      payload.mode = 'edit';
    } else {
      payload.mode = 'generate';
    }

    setLastPayload(payload);

    try {
      const response = await fetch('/api/worker-proxy', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          targetUrl: workerConfig.url || 'https://api.tattty.com',
          customHeaders: workerConfig.customHeaders,
          payload: payload,
        }),
      });

      const data: WorkerResponse = await response.json();
      setWorkerResponse(data);

      // Save to History
      const historyEntry: HistoryItem = {
        id: `hist_${Date.now()}`,
        timestamp: Date.now(),
        prompt: prompt.trim(),
        inputImage: sourceImage,
        response: data,
        workerUrl: workerConfig.url || 'https://api.tattty.com',
        executionTimeMs: data.execution_time_ms || 1000,
      };

      setHistory((prev) => [historyEntry, ...prev.slice(0, 19)]);

      // Confetti celebratory effect
      confetti({
        particleCount: 40,
        spread: 60,
        origin: { y: 0.7 },
        colors: ['#8b5cf6', '#06b6d4', '#10b981'],
      });
    } catch (err: any) {
      console.error('Error calling worker:', err);
      setWorkerResponse({
        status: 'error',
        error: err.message || 'Network request failed',
        images: [],
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // EDIT CHAINING FUNCTION: Jumps output image right into the Source Drop Zone area!
  const handleSendToEditZone = (imageUrl: string) => {
    setSourceImage(imageUrl);
    setSourceImages([imageUrl]);
    setIsFromPreviousOutput(true);
    // Smooth scroll back to top drop zone area
    topDropZoneRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Restore previous item from history
  const handleSelectHistory = (item: HistoryItem) => {
    setPrompt(item.prompt);
    if (item.inputImage) {
      setSourceImage(item.inputImage);
    }
    setWorkerResponse(item.response);
  };

  const detectedCid = getShopifyCustomerId();
  const currentCustomerId = workerConfig.customerId || detectedCid;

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

      {/* Top Header Navbar with Integration Badges */}
      <header className="border-b border-neutral-200 dark:border-neutral-800 bg-white/90 dark:bg-neutral-950/90 sticky top-0 z-40 backdrop-blur-md">
        <div className="max-w-6xl w-full mx-auto px-3 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-black text-white dark:bg-white dark:text-black flex items-center justify-center font-bold text-sm shadow-sm">
              T
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-black dark:text-white flex items-center gap-2">
                <span>Tattty Image AI</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border border-neutral-300 dark:border-neutral-700">
                  {workerConfig.url.includes('tattty.com') ? 'api.tattty.com' : workerConfig.url}
                </span>
              </h1>
            </div>
          </div>

          {/* Shopify Integration Status Badges */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Customer ID Badge */}
            <span
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-neutral-100 dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 text-neutral-800 dark:text-neutral-200 font-mono text-[11px]"
              title={currentCustomerId ? `Shopify Customer ID: ${currentCustomerId}` : 'Shopify Customer ID not detected yet'}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Customer:</span>
              <strong className="text-black dark:text-white">
                {currentCustomerId ? currentCustomerId : 'Auto-fetching...'}
              </strong>
            </span>

            {/* Source ID Badge */}
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-neutral-100 dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 text-neutral-800 dark:text-neutral-200 font-mono text-[11px]">
              <span>Source:</span>
              <strong className="text-black dark:text-white">
                {workerConfig.sourceId || 'Edit_100'}
              </strong>
            </span>

            {/* Action Buttons */}
            <div className="flex items-center gap-1.5 ml-1">
              <button
                onClick={() => setShowInspector(!showInspector)}
                className={`p-1.5 rounded-lg border text-xs font-medium flex items-center gap-1 cursor-pointer transition-all ${
                  showInspector
                    ? 'bg-black text-white dark:bg-white dark:text-black border-black'
                    : 'bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-900 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 border border-neutral-300 dark:border-neutral-800'
                }`}
                title="Inspect POST Request & Response JSON"
              >
                <Code2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Inspect JSON</span>
              </button>

              <button
                onClick={() => setShowHistory(true)}
                className="p-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-900 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 border border-neutral-300 dark:border-neutral-800 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-all"
                title="View My Ink Gallery"
              >
                <Sparkles className="w-3.5 h-3.5 text-black dark:text-white" />
                <span className="hidden sm:inline">My Ink</span>
              </button>

              <button
                onClick={() => setShowSettings(true)}
                className="p-1.5 rounded-lg bg-black text-white dark:bg-white dark:text-black border border-black hover:opacity-90 text-xs font-bold flex items-center gap-1 cursor-pointer transition-all shadow-sm"
                title="Open Settings & API Config"
              >
                <Settings className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Config</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-2 sm:px-4 pt-4 space-y-4 relative z-10">
        {/* Natural Language Prompt & Configuration Controls */}
        <PromptBar
          prompt={prompt}
          onPromptChange={setPrompt}
          onSubmit={handleCallWorker}
          isProcessing={isProcessing}
          numOutputs={numOutputs}
          onNumOutputsChange={setNumOutputs}
          hasSourceImage={!!sourceImage}
        />

        {/* Top Drop Zone Ref for Edit Chaining */}
        <div ref={topDropZoneRef} />

        {/* Source Image Drop Zone */}
        <DropZone
          sourceImage={sourceImage}
          sourceImages={sourceImages}
          onImagesChange={(imgs) => {
            setSourceImages(imgs);
            setSourceImage(imgs.length > 0 ? imgs[0] : null);
            if (imgs.length === 0) setIsFromPreviousOutput(false);
          }}
          onImageChange={(img) => {
            setSourceImage(img);
            if (!img) {
              setSourceImages([]);
              setIsFromPreviousOutput(false);
            } else if (sourceImages.length === 0) {
              setSourceImages([img]);
            }
          }}
          isFromPreviousOutput={isFromPreviousOutput}
        />

        {/* JSON Inspector Panel (Collapsible) */}
        {showInspector && (
          <JsonInspector
            lastPayload={lastPayload}
            lastResponse={workerResponse}
            workerUrl={workerConfig.url || 'https://api.tattty.com'}
            onClose={() => setShowInspector(false)}
          />
        )}

        {/* Output Gallery & Live Processing Visualizer */}
        <OutputGallery
          response={workerResponse}
          isProcessing={isProcessing}
          onSendToEditZone={handleSendToEditZone}
          onOpenCompare={(img) => setCompareModalImage(img)}
          onOpenShare={(img) => setShareModalImage(img)}
          onClear={() => setWorkerResponse(null)}
          sourceImage={sourceImage}
          onOpenHistory={() => setShowHistory(true)}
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

      {/* Before / After Compare Split Modal */}
      {compareModalImage && sourceImage && (
        <CompareModal
          sourceImage={sourceImage}
          outputImage={compareModalImage}
          onClose={() => setCompareModalImage(null)}
        />
      )}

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
