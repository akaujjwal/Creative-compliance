import React, { useRef } from 'react';
import { BrandFile } from '../types';

interface DocumentUploadProps {
  files: BrandFile[];
  onChange: (files: BrandFile[]) => void;
}

export const DocumentUpload: React.FC<DocumentUploadProps> = ({ files, onChange }) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles: BrandFile[] = [];
      
      for (let i = 0; i < e.target.files.length; i++) {
        const file = e.target.files[i];
        const isText = file.type === "text/plain" || file.name.endsWith(".md") || file.name.endsWith(".txt") || file.name.endsWith(".csv");
        const isPDF = file.type === "application/pdf";
        
        if (!isText && !isPDF) continue;

        const content = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => {
             if (isText) {
                 resolve(reader.result as string);
             } else {
                 // For PDF, we need base64 without prefix
                 const res = reader.result as string;
                 resolve(res.split(',')[1]);
             }
          };
          if (isText) {
            reader.readAsText(file);
          } else {
            reader.readAsDataURL(file);
          }
        });

        newFiles.push({
          id: Math.random().toString(36).substr(2, 9),
          name: file.name,
          mimeType: file.type,
          content: content,
          isText: isText
        });
      }
      
      onChange([...files, ...newFiles]);
    }
    // Reset input
    if (inputRef.current) inputRef.current.value = '';
  };

  const removeFile = (id: string) => {
    onChange(files.filter(f => f.id !== id));
  };

  return (
    <div className="mb-6">
      <label className="block text-sm font-semibold text-slate-300 mb-2">
        Brand Documents & SOPs
      </label>
      <p className="text-xs text-slate-500 mb-3">
        Upload brand guidelines, fonts rules, or SOPs (PDF, TXT, MD). These rules override the brief.
      </p>

      <div className="space-y-3">
        {/* File List */}
        {files.length > 0 && (
          <div className="grid grid-cols-1 gap-2">
            {files.map(file => (
              <div key={file.id} className="flex items-center justify-between bg-slate-800 border border-slate-700 p-3 rounded text-sm">
                <div className="flex items-center truncate">
                    <span className="mr-3 text-slate-400">
                        {file.isText ? (
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                        ) : (
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                        )}
                    </span>
                    <span className="text-slate-200 truncate max-w-[200px]">{file.name}</span>
                </div>
                <button 
                    onClick={() => removeFile(file.id)}
                    className="text-slate-500 hover:text-red-400 p-1"
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Upload Area */}
        <div 
            className="border-2 border-dashed border-slate-700 hover:border-slate-500 bg-slate-800/30 rounded-lg p-4 flex flex-col items-center justify-center cursor-pointer transition-colors"
            onClick={() => inputRef.current?.click()}
        >
            <input 
                ref={inputRef}
                type="file" 
                multiple 
                accept=".txt,.md,.pdf,.csv"
                className="hidden" 
                onChange={handleFileChange}
            />
            <div className="flex items-center space-x-2 text-slate-400">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                <span className="text-sm font-medium">Add Documents</span>
            </div>
        </div>
      </div>
    </div>
  );
};
