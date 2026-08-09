import React, { useState } from 'react';
import { X, Copy, Check, Share2, Link as LinkIcon, QrCode } from 'lucide-react';

interface ShareModalProps {
  imageUrl: string;
  onClose: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({ imageUrl, onClose }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(imageUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleWebShare = () => {
    if (navigator.share) {
      navigator
        .share({
          title: 'Aura Edit Image Result',
          text: 'Check out this natural language edited image!',
          url: imageUrl,
        })
        .catch(() => {});
    } else {
      handleCopy();
    }
  };

  // Generate QR code URL via free standard service
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
    imageUrl.length > 500 ? 'https://ai.studio/build' : imageUrl
  )}`;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="glass-panel w-full max-w-md p-6 relative space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Share2 className="w-5 h-5 text-cyan-400" />
            <h3 className="font-bold text-base text-white">Share Generated Image</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* QR Code & Direct Link */}
        <div className="flex flex-col items-center justify-center p-4 bg-slate-950/80 rounded-xl border border-white/10 space-y-3">
          <img src={qrUrl} alt="QR Code" className="w-36 h-36 rounded-lg bg-white p-2" />
          <p className="text-xs text-slate-400">Scan to view image on mobile device</p>
        </div>

        {/* Copy Link Input */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-300">Direct Image URL:</label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={imageUrl}
              className="theme-input text-xs font-mono flex-1 truncate"
            />
            <button onClick={handleCopy} className="theme-btn-primary text-xs shrink-0">
              {copied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>
          </div>
        </div>

        {/* Native Web Share */}
        {'share' in navigator && (
          <button
            onClick={handleWebShare}
            className="w-full theme-btn-secondary text-xs flex items-center justify-center gap-2 py-2.5"
          >
            <Share2 className="w-4 h-4 text-cyan-400" />
            <span>Open System Share Menu</span>
          </button>
        )}
      </div>
    </div>
  );
};
