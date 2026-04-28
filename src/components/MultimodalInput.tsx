import React, { useState, useRef, useCallback } from 'react';
import { Image as ImageIcon, Film, X, Plus, Send, Sparkles, Loader2 } from 'lucide-react';
import { AppMode } from '../types';

interface MultimodalInputProps {
  textValue: string;
  onTextChange: (value: string) => void;
  images: string[];
  onImagesChange: (images: string[]) => void;
  onSubmit: () => void;
  mode: AppMode;
  disabled?: boolean;
  isLoading?: boolean;
  maxImages?: number;
}

export const MultimodalInput: React.FC<MultimodalInputProps> = ({
  textValue,
  onTextChange,
  images,
  onImagesChange,
  onSubmit,
  mode,
  disabled = false,
  isLoading = false,
  maxImages = 5
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const modeColors: Record<AppMode, string> = {
    ui: 'from-sky-500 to-blue-600',
    replica: 'from-purple-500 to-pink-600',
    devops: 'from-indigo-500 to-purple-600',
    'backend-api': 'from-green-500 to-emerald-600',
    'database-schema': 'from-orange-500 to-amber-600'
  };

  const modePlaceholders: Record<AppMode, string> = {
    ui: 'Drop sketches, images, videos or describe your UI design here...',
    replica: 'Drop screenshots, videos of the website to clone or describe it...',
    devops: 'Drop architecture diagrams or describe your infrastructure...',
    'backend-api': 'Drop API diagrams or describe your endpoints...',
    'database-schema': 'Drop ER diagrams or describe your data model...'
  };

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setIsDragging(true);
  }, [disabled]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const processFile = useCallback((file: File, currentImages: string[]) => {
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');

    if (!isImage && !isVideo) return Promise.resolve(null);

    if (isVideo && file.size > 20 * 1024 * 1024) {
      alert('Video is too large. Please upload under 20MB.');
      return Promise.resolve(null);
    }

    if (currentImages.length >= maxImages) {
      alert(`Maximum ${maxImages} files allowed`);
      return Promise.resolve(null);
    }

    return new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        resolve(result);
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
  }, [maxImages]);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (disabled) return;

    const files = Array.from(e.dataTransfer.files);
    const filesToProcess = files.slice(0, maxImages - images.length);

    // Process files sequentially to avoid race conditions
    const newImages: string[] = [];
    for (const file of filesToProcess) {
      const result = await processFile(file, [...images, ...newImages]);
      if (result) {
        newImages.push(result);
      }
    }

    if (newImages.length > 0) {
      onImagesChange([...images, ...newImages]);
    }
  }, [disabled, images, maxImages, processFile, onImagesChange]);

  const handleFileSelect = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      const filesToProcess = files.slice(0, maxImages - images.length);

      // Process files sequentially to avoid race conditions
      const newImages: string[] = [];
      for (const file of filesToProcess) {
        const result = await processFile(file, [...images, ...newImages]);
        if (result) {
          newImages.push(result);
        }
      }

      if (newImages.length > 0) {
        onImagesChange([...images, ...newImages]);
      }
    }
    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [images, maxImages, processFile, onImagesChange]);

  const removeImage = (index: number) => {
    onImagesChange(images.filter((_, i) => i !== index));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && (textValue.trim() || images.length > 0)) {
      e.preventDefault();
      onSubmit();
    }
  };

  const isVideo = (src: string) => src.startsWith('data:video');
  const canSubmit = (textValue.trim() || images.length > 0) && !disabled && !isLoading;

  return (
    <div
      className={`relative rounded-2xl border-2 transition-all duration-300 ${
        isDragging
          ? `border-dashed bg-gradient-to-br ${modeColors[mode]} border-white/30 bg-opacity-10`
          : 'border-white/10 bg-slate-900/80'
      } ${disabled ? 'opacity-60' : ''}`}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {/* Glow effect */}
      <div className={`absolute -inset-0.5 bg-gradient-to-r ${modeColors[mode]} rounded-2xl opacity-0 blur-lg transition-opacity ${isDragging ? 'opacity-20' : 'group-hover:opacity-10'}`} />

      <div className="relative">
        {/* Image Previews */}
        {images.length > 0 && (
          <div className="p-3 border-b border-white/5">
            <div className="flex flex-wrap gap-2">
              {images.map((img, index) => (
                <div
                  key={index}
                  className="relative group w-16 h-16 rounded-lg overflow-hidden bg-slate-800 border border-white/10"
                >
                  {isVideo(img) ? (
                    <div className="w-full h-full flex items-center justify-center bg-slate-900">
                      <Film size={20} className="text-slate-500" />
                    </div>
                  ) : (
                    <img src={img} alt={`Upload ${index + 1}`} className="w-full h-full object-cover" />
                  )}
                  <button
                    onClick={() => removeImage(index)}
                    className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                  >
                    <X size={16} className="text-white" />
                  </button>
                  <div className="absolute bottom-0.5 left-0.5 bg-black/70 px-1 py-0.5 rounded text-[8px] font-bold text-white">
                    {index + 1}
                  </div>
                </div>
              ))}

              {/* Add More Button */}
              {images.length < maxImages && (
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={disabled}
                  className="w-16 h-16 rounded-lg border-2 border-dashed border-white/20 flex flex-col items-center justify-center gap-1 hover:border-white/40 hover:bg-white/5 transition-all text-slate-500 hover:text-slate-300"
                >
                  <Plus size={16} />
                  <span className="text-[8px] font-bold">{images.length}/{maxImages}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Main Input Area */}
        <div className="flex items-end gap-3 p-3">
          {/* File Upload Button */}
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled || images.length >= maxImages}
            className={`shrink-0 p-2.5 rounded-xl transition-all ${
              images.length >= maxImages
                ? 'bg-slate-800 text-slate-600 cursor-not-allowed'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white'
            }`}
            title={`Add images or videos (${images.length}/${maxImages})`}
          >
            <div className="relative">
              <ImageIcon size={18} />
              {images.length > 0 && (
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-sky-500 rounded-full text-[8px] font-bold text-white flex items-center justify-center">
                  {images.length}
                </span>
              )}
            </div>
          </button>

          {/* Text Input */}
          <div className="flex-1 relative">
            <textarea
              ref={textareaRef}
              value={textValue}
              onChange={(e) => onTextChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={isDragging ? 'Drop files here...' : modePlaceholders[mode]}
              disabled={disabled}
              rows={2}
              className="w-full bg-transparent text-white placeholder:text-slate-500 text-sm resize-none outline-none leading-relaxed pr-2"
              style={{ minHeight: '52px', maxHeight: '150px' }}
            />
          </div>

          {/* Submit Button */}
          <button
            onClick={onSubmit}
            disabled={!canSubmit}
            className={`shrink-0 p-2.5 rounded-xl transition-all ${
              canSubmit
                ? `bg-gradient-to-r ${modeColors[mode]} text-white shadow-lg hover:opacity-90 active:scale-95`
                : 'bg-slate-800 text-slate-600 cursor-not-allowed'
            }`}
          >
            {isLoading ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Sparkles size={18} />
            )}
          </button>
        </div>

        {/* Helper Text */}
        <div className="px-3 pb-2 flex items-center justify-between">
          <span className="text-[10px] text-slate-600">
            {isDragging ? (
              <span className="text-sky-400">Release to upload</span>
            ) : (
              <>Press Enter to generate, Shift+Enter for new line</>
            )}
          </span>
          <span className="text-[10px] text-slate-600">
            {images.length > 0 && `${images.length} file${images.length > 1 ? 's' : ''} attached`}
          </span>
        </div>
      </div>

      {/* Hidden File Input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelect}
        accept="image/*,video/*"
        multiple
        className="hidden"
        disabled={disabled}
      />

      {/* Drag Overlay */}
      {isDragging && (
        <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-sky-500/10 to-purple-500/10 backdrop-blur-sm flex items-center justify-center z-10 pointer-events-none">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-3 rounded-2xl bg-white/10 flex items-center justify-center">
              <Plus size={32} className="text-white" />
            </div>
            <p className="text-white font-bold">Drop files here</p>
            <p className="text-slate-400 text-sm">Images & Videos supported</p>
          </div>
        </div>
      )}
    </div>
  );
};
