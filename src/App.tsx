import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { DropZone } from './components/DropZone';
import { PromptBar } from './components/PromptBar';
import { OutputGallery } from './components/OutputGallery';
import { CompareModal } from './components/CompareModal';
import { ShareModal } from './components/ShareModal';
import { SettingsPanel } from './components/SettingsPanel';
import { HistoryDrawer } from './components/HistoryDrawer';
import { DEFAULT_THEME, applyThemeToDOM } from './lib/theme';
import { getShopifyCustomerId } from './lib/shopify';
import { HistoryItem, ThemeConfig, WorkerConfig, WorkerPayload, WorkerResponse } from './types';
import { convertImageToTatttyUrl } from './utils/imageConverter';
import { Settings, History, Wand2, Sparkles, ShieldCheck, RefreshCw } from 'lucide-react';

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
          onOpenSettings={() => setShowSettings(true)}
          onOpenHistory={() => setShowHistory(true)}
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
