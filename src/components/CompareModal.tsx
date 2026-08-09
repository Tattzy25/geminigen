import React, { useState } from 'react';
import { X, Sliders, ArrowLeftRight } from 'lucide-react';

interface CompareModalProps {
  sourceImage: string;
  outputImage: string;
  onClose: () => void;
}

export const CompareModal: React.FC<CompareModalProps> = ({
  sourceImage,
  outputImage,
  onClose,
}) => {
  const [sliderPosition, setSliderPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);

  const handleMove = (clientX: number, rect: DOMRect) => {
    const x = clientX - rect.left;
    let percentage = (x / rect.width) * 100;
    if (percentage < 0) percentage = 0;
    if (percentage > 100) percentage = 100;
    setSliderPosition(percentage);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    handleMove(e.touches[0].clientX, rect);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging && e.buttons !== 1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    handleMove(e.clientX, rect);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="glass-panel w-full max-w-4xl p-6 relative overflow-hidden flex flex-col gap-4 max-h-[92vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-cyan-400" />
            <h3 className="font-bold text-base text-white">
              Before / After Interactive Split Comparison
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Split Image Canvas */}
        <div
          className="relative w-full aspect-square max-h-[60vh] bg-slate-950 rounded-xl overflow-hidden border border-white/15 select-none cursor-col-resize"
          onMouseDown={() => setIsDragging(true)}
          onMouseUp={() => setIsDragging(false)}
          onMouseMove={handleMouseMove}
          onTouchMove={handleTouchMove}
        >
          {/* Output Image (After) - Base */}
          <img referrerPolicy="no-referrer"
            src={outputImage}
            alt="After transformation"
            className="absolute inset-0 w-full h-full object-contain"
          />
          <div className="absolute top-3 right-3 bg-black/70 backdrop-blur px-2.5 py-1 rounded-md text-[11px] font-mono text-cyan-400 font-bold border border-cyan-500/30">
            AFTER (Worker Result)
          </div>

          {/* Source Image (Before) - Clipped Overlay */}
          <div
            className="absolute inset-y-0 left-0 overflow-hidden border-r-2 border-white shadow-2xl"
            style={{ width: `${sliderPosition}%` }}
          >
            <img referrerPolicy="no-referrer"
              src={sourceImage}
              alt="Before transformation"
              className="absolute inset-0 w-full h-full object-contain max-w-none"
              style={{ width: '100%' }}
            />
            <div className="absolute top-3 left-3 bg-black/70 backdrop-blur px-2.5 py-1 rounded-md text-[11px] font-mono text-violet-400 font-bold border border-violet-500/30">
              BEFORE (Source Input)
            </div>
          </div>

          {/* Divider Handle Bar */}
          <div
            className="absolute top-0 bottom-0 w-1 bg-white shadow-[0_0_15px_rgba(255,255,255,0.8)] flex items-center justify-center cursor-col-resize"
            style={{ left: `${sliderPosition}%` }}
          >
            <div className="w-8 h-8 rounded-full bg-white text-slate-950 flex items-center justify-center shadow-xl border border-slate-300">
              <ArrowLeftRight className="w-4 h-4" />
            </div>
          </div>
        </div>

        <p className="text-xs text-center text-slate-400">
          Drag the slider horizontally to compare the original source image against the worker generated output.
        </p>
      </div>
    </div>
  );
};
