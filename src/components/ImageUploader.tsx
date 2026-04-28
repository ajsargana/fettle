
import React, { useRef, useState, useCallback } from 'react';
import { Upload, Image as ImageIcon, X, MousePointer2, Film, PlayCircle } from 'lucide-react';
import { DragState } from '../types';

interface ImageUploaderProps {
  onImageSelect: (base64: string | string[]) => void;
  selectedImage: string | string[] | null;
  onClear: () => void;
  disabled?: boolean;
  multiSelect?: boolean;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  onImageSelect,
  selectedImage,
  onClear,
  disabled = false,
  multiSelect = false
}) => {
  const [dragState, setDragState] = useState<DragState>({ isDragging: false });
  const inputRef = useRef<HTMLInputElement>(null);

  const images = Array.isArray(selectedImage) ? selectedImage : selectedImage ? [selectedImage] : [];
  const hasImages = images.length > 0;
  const isVideo = (img: string) => img.startsWith('data:video');

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setDragState({ isDragging: true });
  }, [disabled]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragState({ isDragging: false });
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const processFile = (file: File) => {
    const isImageFile = file.type.startsWith('image/');
    const isVideoFile = file.type.startsWith('video/');

    if (!isImageFile && !isVideoFile) {
      alert('Please upload an image or video file.');
      return;
    }

    // Check video size (limit to ~20MB for browser performance)
    if (isVideoFile && file.size > 20 * 1024 * 1024) {
        alert('Video is too large. Please upload a short clip under 20MB.');
        return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      if (multiSelect) {
        // Add to array (max 5 images)
        if (images.length >= 5) {
          alert('Maximum 5 images allowed');
          return;
        }
        onImageSelect([...images, result]);
      } else {
        onImageSelect(result);
      }
    };
    reader.readAsDataURL(file);
  };

  const processFiles = (files: FileList) => {
    if (multiSelect) {
      const filesToProcess = Array.from(files).slice(0, 5 - images.length);
      filesToProcess.forEach(file => processFile(file));
    } else if (files[0]) {
      processFile(files[0]);
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragState({ isDragging: false });

    if (disabled) return;

    if (e.dataTransfer.files) {
      processFiles(e.dataTransfer.files);
    }
  }, [disabled, multiSelect, images]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processFiles(e.target.files);
    }
  };

  const removeImage = (index: number) => {
    const newImages = images.filter((_, i) => i !== index);
    if (newImages.length === 0) {
      onClear();
    } else {
      onImageSelect(newImages);
    }
  };

  if (hasImages) {
    if (images.length === 1) {
      const singleImage = images[0];
      return (
        <div className="relative w-full h-[180px] bg-slate-950 rounded-xl overflow-hidden group border border-white/10">
          {isVideo(singleImage) ? (
              <div className="w-full h-full flex items-center justify-center bg-black">
                  <video
                      src={singleImage}
                      controls
                      className="max-h-full w-full object-contain"
                  />
              </div>
          ) : (
              <img
              src={singleImage}
              alt="Uploaded diagram"
              className="w-full h-full object-contain p-3"
              />
          )}

          <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm z-10">
            <button
              onClick={onClear}
              disabled={disabled}
              className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-all transform hover:scale-105 font-bold text-sm shadow-xl"
            >
              <X size={16} />
              {isVideo(singleImage) ? 'Remove' : 'Reset'}
            </button>
          </div>
        </div>
      );
    }

    // Multi-image grid view
    return (
      <div className="relative w-full bg-slate-950 rounded-xl border border-white/10 p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold text-white">
            {images.length} image{images.length > 1 ? 's' : ''}
          </span>
          <button
            onClick={onClear}
            disabled={disabled}
            className="text-[10px] px-2 py-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg border border-red-500/20 transition-all font-bold"
          >
            Clear
          </button>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {images.map((img, index) => (
            <div key={index} className="relative group aspect-video bg-slate-900 rounded-lg overflow-hidden border border-white/5">
              {isVideo(img) ? (
                <video src={img} className="w-full h-full object-cover" />
              ) : (
                <img src={img} alt={`Upload ${index + 1}`} className="w-full h-full object-cover" />
              )}
              <div className="absolute top-1 left-1 bg-slate-950/80 backdrop-blur-sm px-1.5 py-0.5 rounded text-[10px] font-bold text-white">
                {index + 1}
              </div>
              <button
                onClick={() => !disabled && removeImage(index)}
                disabled={disabled}
                className="absolute top-1 right-1 bg-red-500 hover:bg-red-600 text-white p-1 rounded-md opacity-0 group-hover:opacity-100 transition-all shadow-lg"
              >
                <X size={10} />
              </button>
            </div>
          ))}
          {images.length < 5 && multiSelect && (
            <button
              onClick={() => !disabled && inputRef.current?.click()}
              disabled={disabled}
              className="aspect-video border-2 border-dashed border-white/20 rounded-lg flex items-center justify-center hover:border-primary-500/50 hover:bg-primary-500/5 transition-all text-slate-500 hover:text-primary-400"
            >
              <div className="text-center">
                <Upload size={16} className="mx-auto" />
                <span className="text-[10px] font-bold">Add</span>
              </div>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={() => !disabled && inputRef.current?.click()}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      className={`
        w-full h-[180px] flex flex-col items-center justify-center
        border-2 border-dashed rounded-xl transition-all duration-300 cursor-pointer
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:border-primary-500/50 hover:bg-primary-500/5'}
        ${dragState.isDragging ? 'border-primary-500 bg-primary-500/10 scale-[0.98]' : 'border-white/10 bg-slate-900/40'}
      `}
    >
      <input
        type="file"
        ref={inputRef}
        onChange={handleInputChange}
        accept="image/*,video/*"
        multiple={multiSelect}
        className="hidden"
        disabled={disabled}
      />

      <div className="flex flex-col items-center gap-3 text-slate-400 p-4 text-center">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-500 shadow-lg ${dragState.isDragging ? 'bg-primary-500 text-white rotate-12' : 'bg-slate-800 text-slate-500'}`}>
          {dragState.isDragging ? <Upload size={20} /> : <div className="relative"><ImageIcon size={20} /><div className="absolute -bottom-1 -right-1 bg-slate-700 rounded-full p-0.5 border border-slate-800"><Film size={8} /></div></div>}
        </div>
        <div>
          <h3 className="text-sm font-bold text-white mb-1">
            {dragState.isDragging ? 'Drop Input' : 'Upload Source'}
          </h3>
          <p className="text-slate-500 text-xs leading-relaxed">
            {multiSelect
              ? 'Drop multiple screens (max 5)'
              : 'Drop screenshot or video'}
          </p>
        </div>
        <div className="inline-flex items-center gap-1 px-2 py-1 bg-white/5 border border-white/10 rounded-full text-[10px] font-semibold text-slate-500">
           <MousePointer2 size={10} className="text-primary-500" /> PNG, JPG, MP4
        </div>
      </div>
    </div>
  );
};
