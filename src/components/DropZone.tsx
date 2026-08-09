import React, { useEffect, useMemo } from 'react';
import { useMediaDrop } from 'react-mediadrop';
import { createXhrUploadTransport } from 'react-mediadrop/xhr-upload';
import { Upload, X, Loader2 } from 'lucide-react';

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
}) => {
  const images = sourceImages && sourceImages.length > 0
    ? sourceImages.slice(0, 2)
    : sourceImage
    ? [sourceImage]
    : [];

  const transport = useMemo(
    () =>
      createXhrUploadTransport({
        endpoint: '/api/convert-image',
        method: 'POST',
        fieldName: 'file',
      }),
    []
  );

  const mediadrop = useMediaDrop({
    transport,
    restrictions: {
      accept: ['image/*'],
      maxFiles: 2,
    },
    concurrency: 2,
  });

  const { getRootProps, getInputProps, isDragActive, files } = mediadrop;

  useEffect(() => {
    files.forEach((f) => {
      if (f.status === 'accepted' && !f.uploadStatus) {
        mediadrop.uploadFile(f.id);
      }
    });
  }, [files, mediadrop]);

  useEffect(() => {
    const newlyDone = files.filter(f => f.status === 'accepted' && f.uploadStatus === 'done');
    if (newlyDone.length > 0) {
      const newUrls: string[] = [];
      newlyDone.forEach(f => {
        const res = (f.uploadResult as any)?.response;
        if (typeof res === 'string') newUrls.push(res.trim());
        else if (res?.url) newUrls.push(res.url);
      });
      
      if (newUrls.length > 0) {
        const updated = [...images, ...newUrls].slice(0, 2);
        if (onImagesChange) onImagesChange(updated);
        if (onImageChange) onImageChange(updated[0] || null);
        mediadrop.clearFiles();
      }
    }
  }, [files, images, onImagesChange, onImageChange, mediadrop]);

  const handleRemove = (index: number) => {
    const updated = images.filter((_, i) => i !== index);
    if (onImagesChange) onImagesChange(updated);
    if (onImageChange) onImageChange(updated[0] || null);
  };

  const isUploading = files.some(f => f.uploadStatus === 'uploading' || f.uploadStatus === 'queued');

  return (
    <div className="flex flex-col gap-2 w-full">
      <div 
        {...getRootProps()}
        className={`p-6 border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition-colors ${
          isDragActive ? 'border-black bg-neutral-50 dark:border-white dark:bg-neutral-900' : 'border-neutral-300 hover:border-black dark:border-neutral-700 dark:hover:border-neutral-500'
        }`}
      >
        <input {...getInputProps()} />
        {isUploading ? (
          <Loader2 className="w-6 h-6 animate-spin text-neutral-500 mb-2" />
        ) : (
          <Upload className="w-6 h-6 text-neutral-500 mb-2" />
        )}
        <p className="text-sm font-medium text-neutral-600 dark:text-neutral-400">
          {isUploading ? 'Uploading...' : 'Drop images here or click to browse'}
        </p>
      </div>

      {files.map(f => f.uploadStatus === 'error' && (
        <div key={f.id} className="text-xs text-red-500 bg-red-50 dark:bg-red-950/30 p-2 rounded">
          Upload failed: {(f.uploadError as any)?.message || 'Unknown error'}
        </div>
      ))}

      {images.length > 0 && (
        <div className="flex gap-2 flex-wrap mt-2">
          {images.map((img, i) => (
            <div key={i} className="relative w-20 h-20 rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-800">
              <img src={img} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              <button 
                onClick={(e) => { e.stopPropagation(); handleRemove(i); }}
                className="absolute top-1 right-1 bg-black/50 hover:bg-black text-white p-1 rounded-full transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
