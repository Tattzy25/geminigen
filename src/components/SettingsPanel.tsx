import React, { useState, useRef } from 'react';
import {
  X,
  Settings,
  Cpu,
  Palette,
  Type,
  Check,
  RotateCcw,
  Code2,
  Copy,
  Activity,
  Sliders,
  Shield,
  Download,
  Sparkles,
  Image as ImageIcon,
  Upload,
  Trash2,
  Eye,
  Layers,
  FileJson,
  UploadCloud,
  Wand2,
  Grid,
  Zap,
  SlidersHorizontal,
  SlidersVertical,
  Sliders as SlidersIcon,
  Sun,
  Moon,
  Monitor,
  Sparkle,
} from 'lucide-react';
import { ThemeConfig, WorkerConfig } from '../types';
import { COLOR_PRESETS, BACKGROUND_PRESETS, DEFAULT_THEME } from '../lib/theme';
import { getShopifyCustomerId } from '../lib/shopify';

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  themeConfig: ThemeConfig;
  onUpdateTheme: (newConfig: ThemeConfig) => void;
  workerConfig: WorkerConfig;
  onUpdateWorker: (newWorker: WorkerConfig) => void;
  onResetTheme: () => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  isOpen,
  onClose,
  themeConfig,
  onUpdateTheme,
  workerConfig,
  onUpdateWorker,
  onResetTheme,
}) => {
  const [activeTab, setActiveTab] = useState<
    'appearance' | 'bg-image' | 'micro-fx' | 'typography' | 'worker' | 'code' | 'presets'
  >('appearance');

  const [testResult, setTestResult] = useState<{
    status: 'idle' | 'testing' | 'success' | 'error';
    message?: string;
    latency?: number;
  }>({ status: 'idle' });

  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedCss, setCopiedCss] = useState(false);
  const [sampleWorkerCode, setSampleWorkerCode] = useState<string>('');
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleTestWorker = async () => {
    setTestResult({ status: 'testing' });
    try {
      const res = await fetch('/api/test-worker', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetUrl: workerConfig.url,
          headers: workerConfig.customHeaders,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setTestResult({
          status: 'success',
          message: data.message,
          latency: data.latency_ms,
        });
      } else {
        setTestResult({
          status: 'error',
          message: data.message || 'Worker connection failed',
          latency: data.latency_ms,
        });
      }
    } catch (err: any) {
      setTestResult({
        status: 'error',
        message: err.message || 'Connection ping failed',
      });
    }
  };

  const fetchWorkerCodeSample = async () => {
    try {
      const res = await fetch('/api/sample-worker-code');
      const text = await res.text();
      setSampleWorkerCode(text);
    } catch {
      setSampleWorkerCode('// Error loading sample worker script');
    }
  };

  const copyWorkerCode = () => {
    navigator.clipboard.writeText(sampleWorkerCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const exportThemeCss = () => {
    const css = `:root {
  --primary-color: ${themeConfig.primaryColor};
  --accent-color: ${themeConfig.accentColor};
  --theme-border-color: ${themeConfig.borderColor || '#000000'};
  --border-radius: ${themeConfig.borderRadius}px;
  --blur-strength: ${themeConfig.blurStrength}px;
  --base-font-size: ${themeConfig.baseFontSize}px;
  --border-width: ${themeConfig.borderWidth}px;
  --button-padding: ${themeConfig.buttonPadding};
  --bg-image-opacity: ${themeConfig.bgImageOpacity ?? 0.3};
  --bg-image-blur: ${themeConfig.bgImageBlur ?? 0}px;
}`;
    navigator.clipboard.writeText(css);
    setCopiedCss(true);
    setTimeout(() => setCopiedCss(false), 2000);
  };

  const exportThemeJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(themeConfig, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `tattty-theme-${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleImportThemeJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const imported = JSON.parse(event.target?.result as string);
        onUpdateTheme({ ...DEFAULT_THEME, ...imported });
        alert('Theme configuration successfully imported!');
      } catch (err) {
        alert('Invalid theme JSON file format.');
      }
    };
    reader.readAsText(file);
  };

  // Background Image Drag & Drop
  const handleBgFileUpload = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file (PNG, JPG, WebP, SVG).');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      if (result) {
        onUpdateTheme({
          ...themeConfig,
          backgroundImage: result,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleBgFileUpload(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div
        className="w-full max-w-4xl bg-white dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 border-2 border-black dark:border-white rounded-2xl shadow-2xl relative overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-black text-white dark:bg-white dark:text-black flex items-center justify-center font-bold text-sm shadow-sm">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold tracking-tight text-black dark:text-white">
                  Studio Config & Theme Controls
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-black text-white dark:bg-white dark:text-black font-semibold">
                  2026/2027 SPEC
                </span>
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Customize default Black & White theme, background uploads, typography, and API worker endpoint
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-neutral-500 hover:text-black dark:hover:text-white hover:bg-neutral-200 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
            title="Close Config Panel"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Category Tabs */}
        <div className="flex items-center gap-1.5 p-2 sm:p-3 bg-neutral-100 dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800 overflow-x-auto no-scrollbar">
          {[
            { id: 'appearance', label: 'B&W Theme & Colors', icon: Palette },
            { id: 'bg-image', label: 'Background Studio', icon: ImageIcon },
            { id: 'micro-fx', label: 'Micro-FX & Physics', icon: Zap },
            { id: 'typography', label: 'Typography & Layout', icon: Type },
            { id: 'worker', label: 'API Worker Endpoint', icon: Cpu },
            { id: 'code', label: 'Worker Script', icon: Code2 },
            { id: 'presets', label: 'Presets & Export', icon: FileJson },
          ].map((tab) => {
            const IconComponent = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as any);
                  if (tab.id === 'code') fetchWorkerCodeSample();
                }}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-black text-white dark:bg-white dark:text-black shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white hover:bg-neutral-200 dark:hover:bg-neutral-800'
                }`}
              >
                <IconComponent className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Tab Content Container */}
        <div className="overflow-y-auto flex-1 p-4 sm:p-6 space-y-6">
          {/* TAB 1: B&W THEME & COLOR CUSTOMIZER */}
          {activeTab === 'appearance' && (
            <div className="space-y-6">
              {/* Default B&W Mode Selector */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-black dark:text-white flex items-center gap-2">
                    <Palette className="w-4 h-4 text-neutral-800 dark:text-neutral-200" />
                    <span>Primary Theme Mode (Default: Black & White)</span>
                  </label>
                  <button
                    onClick={() => onUpdateTheme({ ...DEFAULT_THEME })}
                    className="text-xs font-mono text-black dark:text-white underline hover:opacity-80 cursor-pointer"
                  >
                    Set Standard B&W Default
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    {
                      id: 'monochrome',
                      title: 'Stark B&W (Default)',
                      desc: 'Pure high-contrast black & white',
                    },
                    {
                      id: 'light',
                      title: 'Clean White',
                      desc: 'Minimal crisp white canvas',
                    },
                    {
                      id: 'oled',
                      title: 'OLED Obsidian',
                      desc: 'Deep black for dark rooms',
                    },
                    {
                      id: 'cyber',
                      title: 'Cyber Grid B&W',
                      desc: 'High-voltage matrix theme',
                    },
                  ].map((mode) => (
                    <button
                      key={mode.id}
                      onClick={() =>
                        onUpdateTheme({ ...themeConfig, mode: mode.id as any })
                      }
                      className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all ${
                        themeConfig.mode === mode.id
                          ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black font-bold shadow-md'
                          : 'border-neutral-300 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:border-black dark:hover:border-white'
                      }`}
                    >
                      <div className="text-xs font-bold">{mode.title}</div>
                      <div className="text-[10px] opacity-80 mt-1">{mode.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Color Palette Presets */}
              <div className="space-y-3">
                <label className="text-xs font-bold uppercase tracking-wider text-black dark:text-white">
                  Monochrome Palette Presets
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {COLOR_PRESETS.map((preset, idx) => (
                    <button
                      key={idx}
                      onClick={() =>
                        onUpdateTheme({
                          ...themeConfig,
                          primaryColor: preset.primary,
                          accentColor: preset.accent,
                          borderColor: preset.border || preset.primary,
                        })
                      }
                      className="p-3 rounded-xl border border-neutral-300 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 hover:border-black dark:hover:border-white flex items-center justify-between cursor-pointer transition-all"
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className="w-4 h-4 rounded-full border border-neutral-400"
                          style={{
                            background: `linear-gradient(135deg, ${preset.primary}, ${preset.accent})`,
                          }}
                        />
                        <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                          {preset.name}
                        </span>
                      </div>
                      {themeConfig.primaryColor === preset.primary && (
                        <Check className="w-3.5 h-3.5 text-black dark:text-white" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Hex Color Pickers */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-neutral-100 dark:bg-neutral-900 p-4 rounded-xl border border-neutral-300 dark:border-neutral-800">
                {/* Primary Color Picker */}
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200">
                    Primary Accent Color:
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={themeConfig.primaryColor || '#000000'}
                      onChange={(e) =>
                        onUpdateTheme({ ...themeConfig, primaryColor: e.target.value })
                      }
                      className="w-8 h-8 rounded-lg cursor-pointer border border-neutral-400"
                    />
                    <input
                      type="text"
                      value={themeConfig.primaryColor || '#000000'}
                      onChange={(e) =>
                        onUpdateTheme({ ...themeConfig, primaryColor: e.target.value })
                      }
                      className="theme-input text-xs font-mono w-full"
                    />
                  </div>
                </div>

                {/* Accent Color Picker */}
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200">
                    Secondary Accent:
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={themeConfig.accentColor || '#171717'}
                      onChange={(e) =>
                        onUpdateTheme({ ...themeConfig, accentColor: e.target.value })
                      }
                      className="w-8 h-8 rounded-lg cursor-pointer border border-neutral-400"
                    />
                    <input
                      type="text"
                      value={themeConfig.accentColor || '#171717'}
                      onChange={(e) =>
                        onUpdateTheme({ ...themeConfig, accentColor: e.target.value })
                      }
                      className="theme-input text-xs font-mono w-full"
                    />
                  </div>
                </div>

                {/* Border Color Picker */}
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200">
                    Component Border Line:
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={themeConfig.borderColor || '#000000'}
                      onChange={(e) =>
                        onUpdateTheme({ ...themeConfig, borderColor: e.target.value })
                      }
                      className="w-8 h-8 rounded-lg cursor-pointer border border-neutral-400"
                    />
                    <input
                      type="text"
                      value={themeConfig.borderColor || '#000000'}
                      onChange={(e) =>
                        onUpdateTheme({ ...themeConfig, borderColor: e.target.value })
                      }
                      className="theme-input text-xs font-mono w-full"
                    />
                  </div>
                </div>
              </div>

              {/* Interactive Live Preview Component Card */}
              <div className="bg-neutral-50 dark:bg-neutral-900/60 p-4 rounded-xl border border-neutral-300 dark:border-neutral-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                    <Eye className="w-4 h-4 text-black dark:text-white" />
                    <span>Real-Time Component Interactive Preview</span>
                  </span>
                  <span className="text-[10px] text-neutral-500 font-mono">
                    Live UI updates
                  </span>
                </div>

                <div className="p-4 rounded-xl border bg-white dark:bg-neutral-950 flex flex-wrap items-center gap-3 border-black dark:border-white shadow-sm">
                  <button className="theme-btn-primary text-xs">
                    Primary Button
                  </button>
                  <button className="theme-btn-secondary text-xs">
                    Secondary Button
                  </button>
                  <span className="px-2.5 py-1 rounded-full text-xs font-mono border border-black dark:border-white bg-black text-white dark:bg-white dark:text-black">
                    B&W Badge
                  </span>
                  <input
                    type="text"
                    readOnly
                    value="Sample Text Input"
                    className="theme-input text-xs max-w-[160px]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: BACKGROUND STUDIO & IMAGE UPLOAD */}
          {activeTab === 'bg-image' && (
            <div className="space-y-6">
              {/* Background Image Upload Zone */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-black dark:text-white flex items-center gap-2">
                    <UploadCloud className="w-4 h-4 text-black dark:text-white" />
                    <span>Upload Custom Background Image</span>
                  </label>
                  {themeConfig.backgroundImage && (
                    <button
                      onClick={() =>
                        onUpdateTheme({ ...themeConfig, backgroundImage: null })
                      }
                      className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove Background</span>
                    </button>
                  )}
                </div>

                {/* Drag and Drop Zone */}
                <div
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-3 ${
                    dragActive
                      ? 'border-black bg-neutral-100 dark:border-white dark:bg-neutral-900'
                      : 'border-neutral-300 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/50 hover:border-black dark:hover:border-white'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.[0]) handleBgFileUpload(e.target.files[0]);
                    }}
                  />

                  {themeConfig.backgroundImage ? (
                    <div className="flex flex-col items-center gap-3">
                      <img referrerPolicy="no-referrer"
                        src={themeConfig.backgroundImage}
                        alt="Current Background"
                        className="w-32 h-20 object-cover rounded-xl border border-black dark:border-white shadow-md"
                      />
                      <p className="text-xs font-bold text-black dark:text-white">
                        Background Image Active! Click or Drag to replace.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="w-12 h-12 rounded-full bg-black text-white dark:bg-white dark:text-black flex items-center justify-center">
                        <Upload className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-black dark:text-white">
                          Drag & drop custom background image here, or click to browse
                        </p>
                        <p className="text-[11px] text-neutral-500 mt-1">
                          Supports PNG, JPG, WebP, SVG. Rendered live on studio canvas.
                        </p>
                      </div>
                    </>
                  )}
                </div>

                {/* Paste Direct URL Input */}
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                    Or Paste Image URL:
                  </span>
                  <input
                    type="url"
                    value={themeConfig.backgroundImage || ''}
                    onChange={(e) =>
                      onUpdateTheme({
                        ...themeConfig,
                        backgroundImage: e.target.value.trim() || null,
                      })
                    }
                    placeholder="https://images.unsplash.com/photo-..."
                    className="theme-input text-xs font-mono w-full"
                  />
                </div>
              </div>

              {/* Curated 2026 Background Presets */}
              <div className="space-y-3">
                <label className="text-xs font-bold uppercase tracking-wider text-black dark:text-white flex items-center gap-2">
                  <Grid className="w-4 h-4 text-black dark:text-white" />
                  <span>Curated 2026 B&W Texture Presets</span>
                </label>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {BACKGROUND_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      onClick={() =>
                        onUpdateTheme({
                          ...themeConfig,
                          backgroundImage: preset.url,
                        })
                      }
                      className={`relative group rounded-xl overflow-hidden border text-left cursor-pointer transition-all ${
                        themeConfig.backgroundImage === preset.url
                          ? 'border-2 border-black dark:border-white ring-2 ring-black/20 dark:ring-white/20'
                          : 'border-neutral-300 dark:border-neutral-800 hover:border-black dark:hover:border-white'
                      }`}
                    >
                      <img referrerPolicy="no-referrer"
                        src={preset.thumb}
                        alt={preset.name}
                        className="w-full h-20 object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent p-2.5 flex items-end">
                        <span className="text-xs font-bold text-white tracking-tight drop-shadow-sm">
                          {preset.name}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Background Tuning Sliders */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-neutral-100 dark:bg-neutral-900 p-4 rounded-xl border border-neutral-300 dark:border-neutral-800">
                {/* Opacity Slider */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold text-neutral-800 dark:text-neutral-200">
                    <span>Background Opacity:</span>
                    <span className="font-mono">
                      {Math.round((themeConfig.bgImageOpacity ?? 0.3) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={themeConfig.bgImageOpacity ?? 0.3}
                    onChange={(e) =>
                      onUpdateTheme({
                        ...themeConfig,
                        bgImageOpacity: Number(e.target.value),
                      })
                    }
                    className="w-full accent-black dark:accent-white cursor-pointer"
                  />
                </div>

                {/* Blur Slider */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold text-neutral-800 dark:text-neutral-200">
                    <span>Background Blur:</span>
                    <span className="font-mono">
                      {themeConfig.bgImageBlur ?? 0}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="30"
                    value={themeConfig.bgImageBlur ?? 0}
                    onChange={(e) =>
                      onUpdateTheme({
                        ...themeConfig,
                        bgImageBlur: Number(e.target.value),
                      })
                    }
                    className="w-full accent-black dark:accent-white cursor-pointer"
                  />
                </div>

                {/* Sizing Mode */}
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200">
                    Image Fit & Scaling:
                  </span>
                  <select
                    value={themeConfig.bgImageSize || 'cover'}
                    onChange={(e) =>
                      onUpdateTheme({
                        ...themeConfig,
                        bgImageSize: e.target.value as any,
                      })
                    }
                    className="theme-input text-xs font-semibold w-full cursor-pointer"
                  >
                    <option value="cover">Cover (Fill Screen)</option>
                    <option value="contain">Contain (Fit Aspect)</option>
                    <option value="tile">Tile Grid Pattern</option>
                    <option value="center">Center Unscaled</option>
                  </select>
                </div>

                {/* Overlay Mask Mode */}
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200">
                    Overlay Mask & Tint:
                  </span>
                  <select
                    value={themeConfig.bgImageOverlay || 'none'}
                    onChange={(e) =>
                      onUpdateTheme({
                        ...themeConfig,
                        bgImageOverlay: e.target.value as any,
                      })
                    }
                    className="theme-input text-xs font-semibold w-full cursor-pointer"
                  >
                    <option value="none">None (Pure Image)</option>
                    <option value="dark-vignette">Dark Vignette Mask</option>
                    <option value="white-mist">Soft White Mist</option>
                    <option value="grid-mesh">16px Grid Lines Overlay</option>
                    <option value="noise">Monochrome Noise Tint</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: MICRO-FX & MOTION PHYSICS */}
          {activeTab === 'micro-fx' && (
            <div className="space-y-6">
              {/* Corner Radius & Glass Blur */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-neutral-100 dark:bg-neutral-900 p-4 rounded-xl border border-neutral-300 dark:border-neutral-800">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold text-neutral-800 dark:text-neutral-200">
                    <span>Component Border Radius:</span>
                    <span className="font-mono">{themeConfig.borderRadius}px</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="32"
                    value={themeConfig.borderRadius}
                    onChange={(e) =>
                      onUpdateTheme({
                        ...themeConfig,
                        borderRadius: Number(e.target.value),
                      })
                    }
                    className="w-full accent-black dark:accent-white cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-neutral-500">
                    <span>0px (Sharp Brutalist)</span>
                    <span>12px (Modern)</span>
                    <span>32px (Pill)</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold text-neutral-800 dark:text-neutral-200">
                    <span>Border Line Thickness:</span>
                    <span className="font-mono">{themeConfig.borderWidth}px</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="4"
                    value={themeConfig.borderWidth}
                    onChange={(e) =>
                      onUpdateTheme({
                        ...themeConfig,
                        borderWidth: Number(e.target.value),
                      })
                    }
                    className="w-full accent-black dark:accent-white cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-neutral-500">
                    <span>1px (Fine Hairline)</span>
                    <span>2px (Bold Crisp)</span>
                    <span>4px (Brutalist Heavy)</span>
                  </div>
                </div>
              </div>

              {/* Shadow & Elevation depth */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-black dark:text-white">
                  Shadow & Spatial Depth Style
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { id: 'none', label: 'Flat Zero Shadow' },
                    { id: 'crisp-2d', label: 'Crisp 2D Outline' },
                    { id: 'brutalist', label: 'Brutalist Hard Offset' },
                    { id: 'soft-glow', label: 'Soft Layered Elevation' },
                  ].map((s) => (
                    <button
                      key={s.id}
                      onClick={() =>
                        onUpdateTheme({
                          ...themeConfig,
                          shadowStyle: s.id as any,
                        })
                      }
                      className={`p-3 rounded-xl text-xs font-bold border cursor-pointer transition-all ${
                        (themeConfig.shadowStyle || 'crisp-2d') === s.id
                          ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black shadow-sm'
                          : 'border-neutral-300 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:border-black dark:hover:border-white'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Motion Speed physics */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-black dark:text-white">
                  Interactive Motion Physics & Transition Tuning
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { id: 'snappy', label: 'Snappy Fast (100ms)' },
                    { id: 'smooth', label: 'Smooth Fluid (200ms)' },
                    { id: 'springy', label: 'Springy 2026 Bounce' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      onClick={() =>
                        onUpdateTheme({
                          ...themeConfig,
                          motionSpeed: m.id as any,
                        })
                      }
                      className={`p-3 rounded-xl text-xs font-bold border cursor-pointer transition-all ${
                        (themeConfig.motionSpeed || 'smooth') === m.id
                          ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black shadow-sm'
                          : 'border-neutral-300 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:border-black dark:hover:border-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: TYPOGRAPHY & LAYOUT */}
          {activeTab === 'typography' && (
            <div className="space-y-6">
              {/* Font Stack Selection */}
              <div className="space-y-3">
                <label className="text-xs font-bold uppercase tracking-wider text-black dark:text-white">
                  Font Family System Stack
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {[
                    { id: 'sans', label: 'System UI / SF Pro', preview: 'Inter & SF Pro' },
                    { id: 'display', label: 'Plus Jakarta Sans', preview: 'High-end display' },
                    { id: 'mono', label: 'JetBrains Mono', preview: 'Developer monospace' },
                    { id: 'serif', label: 'Playfair Serif', preview: 'Editorial serif' },
                    { id: 'syne', label: 'Syne / Space Grotesk', preview: 'Futuristic 2026' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() =>
                        onUpdateTheme({ ...themeConfig, fontFamily: f.id as any })
                      }
                      className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all ${
                        themeConfig.fontFamily === f.id
                          ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black font-bold shadow-md'
                          : 'border-neutral-300 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:border-black dark:hover:border-white'
                      }`}
                    >
                      <div className="text-xs font-bold">{f.label}</div>
                      <div className="text-[10px] opacity-75 mt-1">{f.preview}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Base Font Size & Button Size */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-neutral-100 dark:bg-neutral-900 p-4 rounded-xl border border-neutral-300 dark:border-neutral-800">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold text-neutral-800 dark:text-neutral-200">
                    <span>Base Body Font Size:</span>
                    <span className="font-mono">{themeConfig.baseFontSize}px</span>
                  </div>
                  <input
                    type="range"
                    min="12"
                    max="18"
                    value={themeConfig.baseFontSize}
                    onChange={(e) =>
                      onUpdateTheme({
                        ...themeConfig,
                        baseFontSize: Number(e.target.value),
                      })
                    }
                    className="w-full accent-black dark:accent-white cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200">
                    Interactive Button Padding:
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: 'compact', label: 'Compact (32px)' },
                      { id: 'normal', label: 'Standard (40px)' },
                      { id: 'spacious', label: 'Spacious (48px)' },
                      { id: 'touch', label: 'Heavy Touch (56px)' },
                    ].map((p) => (
                      <button
                        key={p.id}
                        onClick={() =>
                          onUpdateTheme({
                            ...themeConfig,
                            buttonPadding: p.id as any,
                          })
                        }
                        className={`p-2 rounded-lg text-[11px] font-bold border cursor-pointer transition-all ${
                          themeConfig.buttonPadding === p.id
                            ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black'
                            : 'border-neutral-300 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-neutral-700 dark:text-neutral-300 hover:border-black dark:hover:border-white'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: WORKER ENDPOINT & API TOOLS */}
          {activeTab === 'worker' && (
            <div className="space-y-5">
              <div className="bg-neutral-50 dark:bg-neutral-900/80 p-4 rounded-xl border border-neutral-300 dark:border-neutral-800 space-y-4">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-black dark:text-white flex items-center gap-1.5">
                    <Cpu className="w-4 h-4 text-black dark:text-white" />
                    <span>Target Worker Endpoint URL</span>
                  </label>
                  <span className="text-[11px] text-neutral-500 font-mono">
                    HTTP POST URL
                  </span>
                </div>

                <div className="space-y-2">
                  <input
                    type="url"
                    value={workerConfig.url}
                    onChange={(e) =>
                      onUpdateWorker({ ...workerConfig, url: e.target.value })
                    }
                    placeholder="https://api.tattty.com"
                    className="w-full theme-input text-xs font-mono"
                  />
                  <div className="flex items-center justify-between text-[11px] text-neutral-500">
                    <span>
                      Standard default endpoint: <code className="font-mono text-black dark:text-white">https://api.tattty.com</code>
                    </span>
                    <button
                      onClick={() => onUpdateWorker({ ...workerConfig, url: 'demo' })}
                      className="text-black dark:text-white underline font-semibold cursor-pointer"
                    >
                      Use Demo Fallback
                    </button>
                  </div>
                </div>

                {/* Benchmark Connection Test */}
                <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                  <button
                    onClick={handleTestWorker}
                    disabled={testResult.status === 'testing'}
                    className="theme-btn-secondary text-xs flex items-center gap-2"
                  >
                    <Activity className="w-4 h-4 text-black dark:text-white" />
                    <span>
                      {testResult.status === 'testing'
                        ? 'Pinging Worker...'
                        : 'Test Worker Connection Ping'}
                    </span>
                  </button>

                  {testResult.status !== 'idle' && (
                    <div className="flex items-center gap-2 text-xs font-mono">
                      {testResult.status === 'success' ? (
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                          <Check className="w-4 h-4" />
                          {testResult.message} ({testResult.latency}ms)
                        </span>
                      ) : (
                        <span className="text-rose-600 dark:text-rose-400 font-bold">
                          {testResult.message}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Shopify Parameters */}
              <div className="bg-neutral-50 dark:bg-neutral-900/80 p-4 rounded-xl border border-neutral-300 dark:border-neutral-800 space-y-4">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-black dark:text-white flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-black dark:text-white" />
                    <span>Shopify Embedded Parameters</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const cid = getShopifyCustomerId();
                      if (cid) {
                        onUpdateWorker({ ...workerConfig, customerId: cid });
                      } else {
                        alert('No Shopify Customer ID found in window globals or environment.');
                      }
                    }}
                    className="text-[11px] font-mono text-black dark:text-white underline cursor-pointer"
                  >
                    Auto-detect Shopify ID
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <span className="text-xs text-neutral-700 dark:text-neutral-300 font-bold">Customer ID:</span>
                    <input
                      type="text"
                      value={workerConfig.customerId || ''}
                      onChange={(e) =>
                        onUpdateWorker({ ...workerConfig, customerId: e.target.value })
                      }
                      placeholder="e.g. 8918949199947"
                      className="w-full theme-input text-xs font-mono"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-xs text-neutral-700 dark:text-neutral-300 font-bold">Source ID:</span>
                    <input
                      type="text"
                      value={workerConfig.sourceId || 'Edit_100'}
                      onChange={(e) =>
                        onUpdateWorker({ ...workerConfig, sourceId: e.target.value })
                      }
                      placeholder="Edit_100"
                      className="w-full theme-input text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs text-neutral-700 dark:text-neutral-300 font-bold">Negative Prompt:</span>
                  <input
                    type="text"
                    value={
                      workerConfig.negativePrompt ??
                      'blurry, low quality, disoriented, extra human body parts'
                    }
                    onChange={(e) =>
                      onUpdateWorker({ ...workerConfig, negativePrompt: e.target.value })
                    }
                    placeholder="blurry, low quality, distortion"
                    className="w-full theme-input text-xs font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: WORKER CODE SCRIPT */}
          {activeTab === 'code' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-neutral-600 dark:text-neutral-300 font-medium">
                  Copy & paste this Cloudflare Worker / Node proxy script into your worker project:
                </p>
                <button
                  onClick={copyWorkerCode}
                  className="theme-btn-primary text-xs"
                >
                  {copiedCode ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span>Copied Worker Script!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy Script</span>
                    </>
                  )}
                </button>
              </div>

              <div className="bg-neutral-950 text-emerald-400 p-4 rounded-xl border border-neutral-800 font-mono text-xs overflow-x-auto max-h-[340px] leading-relaxed">
                <pre>{sampleWorkerCode}</pre>
              </div>
            </div>
          )}

          {/* TAB 7: PRESETS & EXPORT */}
          {activeTab === 'presets' && (
            <div className="space-y-6">
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-black dark:text-white">
                  Export / Import Studio Configurations
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    onClick={exportThemeCss}
                    className="theme-btn-secondary text-xs flex items-center justify-center gap-2 p-3"
                  >
                    <Download className="w-4 h-4" />
                    <span>{copiedCss ? 'CSS Copied to Clipboard!' : 'Export CSS Variables'}</span>
                  </button>

                  <button
                    onClick={exportThemeJson}
                    className="theme-btn-secondary text-xs flex items-center justify-center gap-2 p-3"
                  >
                    <FileJson className="w-4 h-4" />
                    <span>Download Theme JSON File</span>
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-black dark:text-white">
                  Import Custom Theme JSON
                </h3>
                <input
                  type="file"
                  accept="application/json"
                  onChange={handleImportThemeJson}
                  className="theme-input text-xs w-full cursor-pointer"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer Bar */}
        <div className="p-4 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={onResetTheme}
            className="text-xs font-bold text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Default Black & White Theme</span>
          </button>

          <div className="flex items-center gap-2">
            <button onClick={onClose} className="theme-btn-primary text-xs">
              <span>Save & Apply Settings</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
