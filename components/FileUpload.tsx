import React, { useRef, useState } from 'react';
import { FileData } from '../types';

interface FileUploadProps {
  label: string;
  placeholder?: string;
  accept?: string;
  value: FileData[];
  onChange: (files: FileData[]) => void;
  required?: boolean;
  onNotification?: (message: string, type: 'success' | 'error') => void;
  maxFiles?: number;
}

export const FileUpload: React.FC<FileUploadProps> = ({
  label,
  placeholder = "Add creative image",
  accept = "image/*",
  value,
  onChange,
  required,
  onNotification,
  maxFiles = 5
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isFocused, setIsFocused] = useState(false);

  const processFiles = (newFiles: File[]) => {
    const validFiles: File[] = [];
    let skippedCount = 0;

    newFiles.forEach(file => {
        if (file.size > 5 * 1024 * 1024) {
            skippedCount++;
        } else {
            validFiles.push(file);
        }
    });

    if (skippedCount > 0 && onNotification) {
        onNotification(`${skippedCount} image(s) skipped due to size limits (5MB)`, 'error');
    }

    if (validFiles.length === 0) return;

    // Check max files constraint
    const currentCount = value.length;
    const availableSlots = maxFiles - currentCount;
    
    if (availableSlots <= 0) {
        if (onNotification) onNotification(`Maximum of ${maxFiles} images allowed`, 'error');
        return;
    }

    const filesToProcess = validFiles.slice(0, availableSlots);
    if (validFiles.length > availableSlots && onNotification) {
        onNotification(`Only ${availableSlots} image(s) added (max limit reached)`, 'error');
    }

    const processedFiles: FileData[] = [];
    let processedCount = 0;

    filesToProcess.forEach(file => {
        const reader = new FileReader();
        reader.onloadend = () => {
            const base64String = reader.result as string;
            const base64Data = base64String.split(',')[1];
            
            processedFiles.push({
                file,
                preview: base64String,
                base64: base64Data
            });

            processedCount++;
            if (processedCount === filesToProcess.length) {
                 // All done, update state
                 onChange([...value, ...processedFiles]);
                 if (onNotification) {
                     onNotification(`${processedFiles.length} image${processedFiles.length > 1 ? 's' : ''} added`, 'success');
                 }
            }
        };
        reader.readAsDataURL(file);
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
        processFiles(Array.from(files));
    }
    // Reset input value to allow re-uploading same file if needed
    if (inputRef.current) inputRef.current.value = '';
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    const imageFiles: File[] = [];

    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf("image") !== -1) {
        const file = items[i].getAsFile();
        if (file) {
            imageFiles.push(file);
        }
      }
    }
    
    if (imageFiles.length > 0) {
        e.preventDefault();
        e.stopPropagation(); // Stop global listener
        processFiles(imageFiles);
    }
  };

  const removeFile = (index: number) => {
    const newFiles = [...value];
    newFiles.splice(index, 1);
    onChange(newFiles);
  };

  return (
    <div className="mb-6">
      <label className="block text-sm font-semibold text-slate-300 mb-2">
        {label} {required && <span className="text-red-400">*</span>}
      </label>
      
      {/* Input Pill */}
      <div 
        className={`
            relative flex items-center w-full h-12 rounded-full px-4 transition-all duration-200 outline-none
            ${isFocused ? 'bg-slate-700 shadow-[0_0_10px_rgba(99,102,241,0.2)] border-slate-600' : 'bg-slate-800 hover:bg-slate-750 border-transparent'}
            border border-slate-700/50 mb-3
        `}
        tabIndex={0}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        onPaste={handlePaste}
        data-upload-zone="true"
      >
        {/* Plus Button - Primary Action */}
        <button 
          onClick={(e) => {
            e.stopPropagation(); 
            inputRef.current?.click();
          }}
          className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full bg-slate-700 text-slate-400 hover:bg-slate-600 hover:text-white transition-colors mr-3 active:scale-95"
          title="Add images"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        </button>

        <input 
          ref={inputRef}
          type="file" 
          multiple
          accept={accept} 
          className="hidden" 
          onChange={handleFileChange}
        />
        
        {/* Content Area */}
        <div className="flex-grow flex items-center overflow-hidden h-full cursor-pointer" onClick={() => inputRef.current?.click()}>
            {value.length > 0 ? (
              <span className="text-sm text-slate-200 select-none font-medium">
                 {value.length} image{value.length !== 1 ? 's' : ''} added
              </span>
            ) : (
              <span className="text-sm text-slate-500 truncate select-none">
                {placeholder}
              </span>
            )}
        </div>
      </div>

      {/* Image Grid */}
      {value.length > 0 && (
          <div className="grid grid-cols-4 md:grid-cols-5 gap-3 animate-fade-in">
              {value.map((fileData, index) => (
                  <div key={index} className="relative group aspect-square bg-slate-800 rounded-lg overflow-hidden border border-slate-700/50">
                      <img 
                        src={fileData.preview} 
                        alt={`Preview ${index}`} 
                        className="w-full h-full object-cover transition-transform group-hover:scale-105" 
                      />
                      <div className="absolute top-1 left-1 bg-black/60 text-white text-[9px] px-1.5 py-0.5 rounded backdrop-blur-sm">
                          {index + 1}
                      </div>
                      <button 
                        onClick={() => removeFile(index)}
                        className="absolute top-1 right-1 p-1 bg-red-500/80 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                        title="Remove"
                      >
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                  </div>
              ))}
          </div>
      )}
    </div>
  );
};