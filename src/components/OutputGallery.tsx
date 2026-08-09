import React, { useState } from 'react';
import {
  Download,
  Share2,
  Edit3,
  Maximize2,
  Sliders,
  Check,
  Copy,
  Sparkles,
  X,
  AlertTriangle,
} from 'lucide-react';
import { WorkerResponse } from '../types';

interface OutputGalleryProps {
  response: WorkerResponse | null;
  isProcessing: boolean;
  onSendToEditZone: (imageUrl: string) => void;
  onOpenCompare: (imageUrl: string) => void;
  onOpenShare: (imageUrl: string) => void;
  onClear?: () => void;
  sourceImage: string | null;
  onOpenHistory?: () => void;
}

export const OutputGallery: React.FC<OutputGalleryProps> = ({
  response,
  isProcessing,
  onSendToEditZone,
  onOpenCompare,
  onOpenShare,
  onClear,
  sourceImage,
  onOpenHistory,
}) => {
  const [selectedLightboxImage, setSelectedLightboxImage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleDownload = (imgUrl: string, id: string, promptText?: string) => {
    const filename = `generated_image_${promptText ? promptText.slice(0, 20).replace(/[^a-z0-9]/gi, '_') : id}.png`;

    if (imgUrl.startsWith('data:')) {
      const a = document.createElement('a');
      a.href = imgUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }

    // Trigger server-side download proxy to bypass CORS restrictions & force file save
    const downloadApiUrl = `/api/download-image?url=${encodeURIComponent(imgUrl)}&filename=${encodeURIComponent(filename)}`;
    const a = document.createElement('a');
    a.href = downloadApiUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const copyImageUrl = (imgUrl: string, id: string) => {
    navigator.clipboard.writeText(imgUrl);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  if (isProcessing) {
    return (
      <div className="w-full text-center p-6 space-y-4 flex flex-col items-center justify-center min-h-[300px] border border-neutral-200 dark:border-neutral-800 rounded-xl bg-neutral-50/50 dark:bg-neutral-900/50">
        <div className="relative w-16 h-16">
          <div className="absolute inset-0 rounded-full border-4 border-black/10 dark:border-white/10 animate-ping"></div>
          <div className="absolute inset-0 rounded-full border-4 border-t-black dark:border-t-white border-r-transparent border-b-black/40 dark:border-b-white/40 border-l-transparent animate-spin"></div>
          <div className="absolute inset-2 rounded-full bg-white dark:bg-neutral-900 flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-black dark:text-white animate-pulse" />
          </div>
        </div>

        <div>
          <h3 className="text-base font-bold text-black dark:text-white">
            Generating Images...
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
            Calling API endpoint and processing output...
          </p>
        </div>
      </div>
    );
  }

  // Display explicit error banner if API returns an error or status error
  if (response && (response.status === 'error' || response.error)) {
    return (
      <div className="w-full bg-red-50 dark:bg-red-950/50 border-2 border-red-500 rounded-xl p-4 text-red-900 dark:text-red-200 flex flex-col gap-3 shadow-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-sm">
            <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0" />
            <span>Worker API Error (500)</span>
          </div>
          {onClear && (
            <button
              onClick={onClear}
              className="text-xs text-neutral-500 hover:text-black dark:hover:text-white underline cursor-pointer"
            >
              Dismiss
            </button>
          )}
        </div>

        <p className="text-xs font-mono bg-red-100 dark:bg-red-900/60 p-3 rounded-lg border border-red-300 dark:border-red-800 text-red-950 dark:text-red-100 leading-relaxed whitespace-pre-wrap">
          {response.error || 'The API endpoint returned an error or no valid image was returned.'}
        </p>
      </div>
    );
  }

  if (!response || !response.images || response.images.length === 0) {
    return null;
  }

  const imageCount = response.images.length;

  return (
    <div className="w-full p-0 m-0 space-y-3 bg-white">
      {/* Dynamic Grid: 1 image centered, 2-4 images in 2-column layout */}
      <div
        className={`grid gap-3 w-full max-w-full p-0 m-0 ${
          imageCount === 1
            ? 'grid-cols-1 max-w-lg mx-auto'
            : 'grid-cols-2'
        }`}
      >
        {response.images.slice(0, 4).map((img, idx) => (
          <div
            key={img.id || idx}
            className="flex flex-col w-full gap-2"
          >
            {/* ACTION TOOLBAR RIGHT ABOVE THE IMAGE (CENTER ALIGNED, PURE BLACK ICONS, NO BACKGROUNDS) */}
            <div className="w-full flex items-center justify-center gap-3.5 sm:gap-4 py-1.5 px-2 text-black flex-wrap bg-transparent">
              {onOpenHistory && (
                <button
                  onClick={onOpenHistory}
                  className="p-1 hover:opacity-60 transition-opacity cursor-pointer bg-transparent border-0 flex items-center gap-1.5 text-xs font-bold"
                  style={{ color: '#000000' }}
                  title="My Ink Gallery"
                >
                  <Sparkles className="w-4 h-4" style={{ color: '#000000', stroke: '#000000' }} strokeWidth={2.2} />
                  <span style={{ color: '#000000' }}>My Ink</span>
                </button>
              )}

              <button
                onClick={() => onSendToEditZone(img.url)}
                className="p-1 hover:opacity-60 transition-opacity cursor-pointer bg-transparent border-0 flex items-center gap-1 text-xs font-bold"
                style={{ color: '#000000' }}
                title="Send image to source drop zone for editing"
              >
                <Edit3 className="w-4 h-4" style={{ color: '#000000', stroke: '#000000' }} strokeWidth={2.2} />
                <span style={{ color: '#000000' }}>Edit</span>
              </button>

              <button
                onClick={() => handleDownload(img.url, img.id, response.prompt)}
                className="p-1 hover:opacity-60 transition-opacity cursor-pointer bg-transparent border-0"
                style={{ color: '#000000' }}
                title="Download High Resolution Image"
              >
                <Download className="w-4 h-4" style={{ color: '#000000', stroke: '#000000' }} strokeWidth={2.2} />
              </button>

              {sourceImage && (
                <button
                  onClick={() => onOpenCompare(img.url)}
                  className="p-1 hover:opacity-60 transition-opacity cursor-pointer bg-transparent border-0"
                  style={{ color: '#000000' }}
                  title="Compare Before / After"
                >
                  <Sliders className="w-4 h-4" style={{ color: '#000000', stroke: '#000000' }} strokeWidth={2.2} />
                </button>
              )}

              <button
                onClick={() => onOpenShare(img.url)}
                className="p-1 hover:opacity-60 transition-opacity cursor-pointer bg-transparent border-0"
                style={{ color: '#000000' }}
                title="Share Image"
              >
                <Share2 className="w-4 h-4" style={{ color: '#000000', stroke: '#000000' }} strokeWidth={2.2} />
              </button>

              <button
                onClick={() => copyImageUrl(img.url, img.id)}
                className="p-1 hover:opacity-60 transition-opacity cursor-pointer bg-transparent border-0"
                style={{ color: '#000000' }}
                title="Copy Image URL"
              >
                {copiedId === img.id ? (
                  <Check className="w-4 h-4 text-emerald-600" strokeWidth={2.5} />
                ) : (
                  <Copy className="w-4 h-4" style={{ color: '#000000', stroke: '#000000' }} strokeWidth={2.2} />
                )}
              </button>

              <button
                onClick={() => setSelectedLightboxImage(img.url)}
                className="p-1 hover:opacity-60 transition-opacity cursor-pointer bg-transparent border-0"
                style={{ color: '#000000' }}
                title="Fullscreen View"
              >
                <Maximize2 className="w-4 h-4" style={{ color: '#000000', stroke: '#000000' }} strokeWidth={2.2} />
              </button>

              {onClear && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onClear();
                  }}
                  className="p-1 hover:opacity-60 transition-opacity cursor-pointer bg-transparent border-0"
                  style={{ color: '#000000' }}
                  title="Remove Image Output"
                >
                  <X className="w-4 h-4" style={{ color: '#000000', stroke: '#000000' }} strokeWidth={2.2} />
                </button>
              )}
            </div>

            {/* 1:1 Aspect Ratio Square Image Box */}
            <div className="relative w-full aspect-square overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 shadow-sm flex items-center justify-center">
              <img
                src={img.url}
                alt={img.caption || response.prompt || 'Worker Output'}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        ))}
      </div>

      {/* Full-Page Mobile & Desktop Lightbox Modal */}
      {selectedLightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center p-0 m-0 w-screen h-screen"
          onClick={() => setSelectedLightboxImage(null)}
        >
          {/* Top Floating Close Bar */}
          <div className="absolute top-3 right-3 z-50 flex items-center gap-2">
            <button
              onClick={() => setSelectedLightboxImage(null)}
              className="p-2.5 rounded-full bg-neutral-900/90 hover:bg-neutral-800 text-white border border-white/20 shadow-2xl cursor-pointer"
              title="Close Fullscreen View"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Full Screen Image Container */}
          <div className="relative w-full h-full flex items-center justify-center p-1 sm:p-4 bg-black overflow-hidden">
            <img
              src={selectedLightboxImage}
              alt="Full Resolution View"
              className="max-h-full max-w-full aspect-square object-contain shadow-2xl"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>
      )}
    </div>
  );
};
