import React from 'react';
import { Send, Sparkles, Layers, Image as ImageIcon, CornerDownLeft, Zap, Wand2, X, Settings } from 'lucide-react';

interface PromptBarProps {
  prompt: string;
  onPromptChange: (prompt: string) => void;
  onSubmit: () => void;
  isProcessing: boolean;
  numOutputs: number;
  onNumOutputsChange: (num: number) => void;
  onOpenSettings: () => void;
  onOpenHistory: () => void;
  url1: string;
  onUrl1Change: (url: string) => void;
  url2: string;
  onUrl2Change: (url: string) => void;
}

const PROMPT_PRESETS = [
  { label: 'Remove Background', prompt: 'Isolated subject with transparent background, studio product photography' },
  { label: 'Cyberpunk Neon', prompt: 'Futuristic cyberpunk style, neon violet and cyan lights, dark rainy street reflections, high detail' },
  { label: 'Pixar 3D Render', prompt: 'Smooth 3D animated character style, vibrant colors, cinematic lighting, cute expressive features' },
  { label: 'Rembrandt Light', prompt: 'Dramatic Rembrandt oil painting portrait lighting, rich dark shadows, warm golden highlights' },
  { label: 'Expand Canvas 16:9', prompt: 'Seamlessly extend canvas surroundings with wide atmospheric landscape' },
  { label: 'Upscale 4x', prompt: 'Ultra detailed 4k texture enhancement, crisp sharp edges, noise removal' },
  { label: 'Watercolor Ink', prompt: 'Soft delicate watercolor painting with expressive ink splatter and fine paper texture' },
  { label: 'Vintage Film Grain', prompt: '35mm vintage film photograph style, subtle film grain, muted retro color grading, cinematic' },
  { label: 'Studio Portrait', prompt: 'Professional studio portrait with soft box lighting, bokeh depth of field, sharp focus' },
  { label: 'Pencil Sketch', prompt: 'Detailed graphite pencil sketch on textured paper, hand-drawn shading and fine linework' },
  { label: 'Anime Style', prompt: 'Japanese anime aesthetic with vibrant cel-shading, detailed clean line art and dynamic lighting' },
  { label: 'Synthwave Sunset', prompt: 'Retro 80s synthwave style, vibrant magenta and violet sunset grid horizon, glowing palm trees' },
  { label: 'Minimalist Vector', prompt: 'Clean flat vector illustration, bold geometric shapes, pastel color palette, modern minimalist design' },
  { label: 'Surreal Oil Painting', prompt: 'Dreamlike surrealist oil painting with fluid textures, imaginative lighting, rich brushstrokes' },
  { label: 'Black & White Noir', prompt: 'High contrast black and white film noir photography, dramatic shadows, moody atmospheric lighting' },
  { label: 'Golden Hour Glow', prompt: 'Warm golden hour sunlight filtering through atmosphere, soft ambient glow, natural lens flare' },
  { label: 'Pop Art Comic', prompt: 'Bold pop art style with halftone dot patterns, vibrant primary colors, expressive ink outlines' },
];

export const PromptBar: React.FC<PromptBarProps> = ({
  prompt,
  onPromptChange,
  onSubmit,
  isProcessing,
  numOutputs,
  onNumOutputsChange,
  onOpenSettings,
  onOpenHistory,
  url1,
  onUrl1Change,
  url2,
  onUrl2Change,
}) => {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      if (prompt.trim() && !isProcessing) {
        onSubmit();
      }
    }
  };

  return (
    <div className="glass-panel p-4 space-y-4">
      <div className="flex items-center justify-between">
        <label className="text-sm font-semibold flex items-center gap-2">
          <Wand2 className="w-4 h-4 text-black dark:text-white" />
          <span>Natural Language Editing Prompt</span>
        </label>
        
        <div className="flex items-center gap-2">
          {prompt && (
            <button
              onClick={() => onPromptChange('')}
              className="text-xs text-neutral-500 hover:text-black dark:hover:text-white flex items-center gap-1 cursor-pointer mr-2"
            >
              <X className="w-3.5 h-3.5" />
              Clear
            </button>
          )}

          <button
            onClick={onOpenHistory}
            className="p-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-900 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 border border-neutral-300 dark:border-neutral-800 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-all"
            title="View My Ink Gallery"
          >
            <Sparkles className="w-3.5 h-3.5 text-black dark:text-white" />
            <span className="hidden sm:inline">My Ink</span>
          </button>

          <button
            onClick={onOpenSettings}
            className="p-1.5 rounded-lg bg-black text-white dark:bg-white dark:text-black border border-black hover:opacity-90 text-xs font-bold flex items-center gap-1 cursor-pointer transition-all shadow-sm"
            title="Open Settings & API Config"
          >
            <Settings className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Customize</span>
          </button>
        </div>
      </div>

      {/* Main Text Area & Submit Button */}
      <div className="relative">
        <textarea
          value={prompt}
          onChange={(e) => onPromptChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Describe the image you want the worker to generate or transform..."
          rows={3}
          className="w-full theme-input resize-none text-sm leading-relaxed pr-28 pb-8 text-black placeholder:text-neutral-700 font-medium"
        />

        {/* Action Controls inside textarea */}
        <div className="absolute bottom-3 right-3 flex items-center gap-2">
          <button
            onClick={onSubmit}
            disabled={!prompt.trim() || isProcessing}
            className={`px-4 py-2 rounded-lg bg-black text-white border border-black text-xs font-bold tracking-wider uppercase inline-flex items-center gap-1.5 shadow-sm transition-all group ${
              !prompt.trim() || isProcessing
                ? 'cursor-not-allowed'
                : 'cursor-pointer hover:bg-white hover:text-black'
            }`}
          >
            {isProcessing ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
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
      </div>

      {/* Prompt Preset Pills */}
      <div className="space-y-1.5 text-center">
        <div className="flex flex-wrap justify-center gap-1.5">
          {PROMPT_PRESETS.map((preset, idx) => (
            <button
              key={idx}
              onClick={() => onPromptChange(preset.prompt)}
              className="text-xs px-2.5 py-1 rounded-full bg-neutral-100 hover:bg-black hover:text-white dark:bg-neutral-900 dark:hover:bg-white dark:hover:text-black border border-neutral-300 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 transition-all cursor-pointer flex items-center gap-1"
            >
              <span>{preset.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Output Configuration Bar */}
      <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        
        {/* Source Image URLs */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Image URL 1"
              value={url1}
              onChange={(e) => onUrl1Change(e.target.value)}
              className="border border-black bg-white text-black rounded px-2 py-1 outline-none w-[200px] h-[30px]"
            />
            {url1 && <img src={url1} alt="" className="w-6 h-6 object-cover rounded" />}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Image URL 2"
              value={url2}
              onChange={(e) => onUrl2Change(e.target.value)}
              className="border border-black bg-white text-black rounded px-2 py-1 outline-none w-[201px] h-[30px]"
            />
            {url2 && <img src={url2} alt="" className="w-6 h-6 object-cover rounded" />}
          </div>
        </div>

        {/* Output Count (1x, 2x, 3x, 4x) */}
        <div className="flex items-center gap-2">
          <span className="text-neutral-700 dark:text-neutral-300 font-medium flex items-center gap-1">
            <Layers className="w-3.5 h-3.5" />
            Image Count:
          </span>
          <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-black">
            {[1, 2, 3, 4].map((num) => (
              <button
                key={num}
                onClick={() => onNumOutputsChange(num)}
                className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors cursor-pointer border border-black ${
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
      </div>
    </div>
  );
};
