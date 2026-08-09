import React, { useRef, useState, useEffect } from 'react';
import { Upload, X, Image as ImageIcon, Check, ArrowDownLeft, Plus, Loader2, Link } from 'lucide-react';
import { convertImageToTatttyUrl } from '../utils/imageConverter';

interface DropZoneProps {
  sourceImage?: string | null;
  sourceImages?: string[];
  onImageChange?: (imageDataUrl: string | null) => void;
  onImagesChange?: (images: string[]) => void;
  isFromPreviousOutput?: boolean;
}

export const DropZone: React.FC<DropZoneProps> = ({
  sourceImage,
  sourceImages,
  onImageChange,
  onImagesChange,
  isFromPreviousOutput,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [images, setImages] = useState<string[]>(
    sourceImages && sourceImages.length > 0
      ? sourceImages.slice(0, 2)
      : sourceImage
      ? [sourceImage]
      : []
  );
  const [isDragging, setIsDragging] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [pastedNotice, setPastedNotice] = useState(false);

  // Sync internal images array with external sourceImage/sourceImages prop changes
  useEffect(() => {
    if (sourceImages) {
      setImages(sourceImages.slice(0, 2));
    } else if (!sourceImage) {
      setImages([]);
    } else if (!images.includes(sourceImage)) {
      setImages([sourceImage]);
    }
  }, [sourceImage, sourceImages]);

  const updateImagesList = (newImages: string[]) => {
    const capped = newImages.slice(0, 2);
    setImages(capped);
    if (onImagesChange) {
      onImagesChange(capped);
    }
    if (onImageChange) {
      onImageChange(capped.length > 0 ? capped[0] : null);
    }
  };

  const handleFiles = async (files: FileList | File[]) => {
    const validFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (validFiles.length === 0) return;

    setIsConverting(true);

    const readers = validFiles.map(
      (file) =>
        new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target?.result as string);
          reader.readAsDataURL(file);
        })
    );

    try {
      const rawUrls = await Promise.all(readers);
      const convertedUrls = await Promise.all(
        rawUrls.map((raw) => convertImageToTatttyUrl(raw))
      );

      const combined = [...images, ...convertedUrls].slice(0, 2);
      updateImagesList(combined);
    } catch (err) {
      console.error('Conversion error:', err);
    } finally {
      setIsConverting(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    const filesToUpload: File[] = [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const file = items[i].getAsFile();
        if (file) filesToUpload.push(file);
      }
    }
    if (filesToUpload.length > 0) {
      handleFiles(filesToUpload);
      setPastedNotice(true);
      setTimeout(() => setPastedNotice(false), 3000);
    }
  };

  const handleRemoveImage = (indexToRemove: number) => {
    const updated = images.filter((_, idx) => idx !== indexToRemove);
    updateImagesList(updated);
  };

  return (
    <div
      className="glass-panel p-4 relative transition-all duration-300"
      onPaste={handlePaste}
    >
      <input
        type="file"
        ref={fileInputRef}
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleFiles(e.target.files);
          }
          if (e.target) e.target.value = '';
        }}
        accept="image/*"
        multiple
        className="hidden"
      />

      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 flex-wrap">
          <ImageIcon className="w-4 h-4 text-black dark:text-white flex-shrink-0" />
          <h3 className="font-semibold text-sm tracking-wide text-black dark:text-white">
            Source Images {images.length > 0 ? `(${images.length}/2)` : '(0/2)'}
          </h3>
          <span className="text-[11px] font-semibold text-black">
            Max two images supports png jpg, web P, JPEG
          </span>
          {isFromPreviousOutput && (
            <span className="flex items-center gap-1 text-[11px] font-medium bg-neutral-200 dark:bg-neutral-800 text-black dark:text-white border border-neutral-400 dark:border-neutral-700 px-2 py-0.5 rounded-full">
              <ArrowDownLeft className="w-3 h-3" />
              Chained Edit Mode
            </span>
          )}
          {isConverting && (
            <span className="flex items-center gap-1.5 text-[11px] font-medium bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300 px-2 py-0.5 rounded-full animate-pulse">
              <Loader2 className="w-3 h-3 animate-spin" />
              Uploading...
            </span>
          )}
        </div>
        {images.length > 0 && (
          <button
            onClick={() => updateImagesList([])}
            className="text-xs text-neutral-600 hover:text-black dark:text-neutral-400 dark:hover:text-white flex items-center gap-1 bg-neutral-200/60 dark:bg-neutral-800 hover:bg-neutral-300 px-2 py-1 rounded-md transition-colors cursor-pointer flex-shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            Clear All
          </button>
        )}
      </div>

      {/* Drop / Thumbnails Zone */}
      {images.length === 0 ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-lg px-3 py-2 text-center cursor-pointer transition-all duration-200 flex items-center justify-center gap-2 ${
            isDragging
              ? 'border-black bg-black/5 dark:border-white dark:bg-white/5'
              : 'border-neutral-300 dark:border-neutral-800 hover:border-black dark:hover:border-white hover:bg-neutral-50 dark:hover:bg-neutral-900/50'
          }`}
        >
          {isConverting ? (
            <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
          ) : (
            <Upload className="w-4 h-4 text-black dark:text-white" />
          )}
          <p className="text-xs font-medium text-neutral-800 dark:text-neutral-200">
            {isConverting ? (
              'Uploading image...'
            ) : (
              <>
                Drag & drop source images here or <span className="text-black dark:text-white underline font-semibold">browse</span>
              </>
            )}
          </p>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`p-2 rounded-xl border transition-all ${
            isDragging
              ? 'border-black bg-black/5 dark:border-white dark:bg-white/5'
              : 'border-neutral-300 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/40'
          }`}
        >
          <div className="flex flex-wrap gap-2.5 items-center">
            {images.map((imgUrl, index) => (
              <div
                key={index}
                className="relative h-20 w-20 sm:h-24 sm:w-24 rounded-lg overflow-hidden border-2 border-black dark:border-white bg-black/10 flex-shrink-0 group shadow-sm"
              >
                <img
                  src={imgUrl}
                  alt={`Source ${index + 1}`}
                  className="w-full h-full object-contain p-0.5 bg-neutral-900/10 dark:bg-neutral-900/80"
                />
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemoveImage(index);
                  }}
                  className="absolute top-1 right-1 bg-black/80 hover:bg-black text-white p-1 rounded-full opacity-90 group-hover:opacity-100 transition-opacity cursor-pointer shadow-md"
                  title="Remove image"
                >
                  <X className="w-3 h-3" />
                </button>
                <span className="absolute bottom-1 left-1 bg-black/80 text-white text-[9px] font-mono px-1.5 py-0.5 rounded flex items-center gap-1">
                  {imgUrl.includes('convert.tattty.com') && <Link className="w-2.5 h-2.5 text-green-400" />}
                  upload_{index + 1}
                </span>
              </div>
            ))}

            {images.length < 2 && (
              <button
                disabled={isConverting}
                onClick={() => fileInputRef.current?.click()}
                className="h-20 w-20 sm:h-24 sm:w-24 rounded-lg border-2 border-dashed border-neutral-400 dark:border-neutral-700 hover:border-black dark:hover:border-white hover:bg-neutral-100 dark:hover:bg-neutral-800 flex flex-col items-center justify-center gap-1 text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white transition-all cursor-pointer flex-shrink-0"
              >
                {isConverting ? <Loader2 className="w-4 h-4 animate-spin text-purple-600" /> : <Plus className="w-4 h-4" />}
                <span className="text-[10px] font-semibold">{isConverting ? 'Uploading...' : `Add upload_${images.length + 1}`}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {pastedNotice && (
        <div className="absolute bottom-2 right-2 bg-black text-white dark:bg-white dark:text-black text-xs font-bold px-3 py-1.5 rounded-lg shadow-lg flex items-center gap-1.5 animate-bounce z-10">
          <Check className="w-4 h-4" />
          Image Pasted from Clipboard!
        </div>
      )}
    </div>
  );
};

