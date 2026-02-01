import React, { useState, useEffect } from 'react';
import { FileData, ComplianceResult, BrandFile } from './types';
import { analyzeCompliance } from './services/geminiService';
import { FileUpload } from './components/FileUpload';
import { DocumentUpload } from './components/DocumentUpload';
import { Checklist } from './components/Checklist';
import { ScoreCard } from './components/ScoreCard';

function App() {
  const [brief, setBrief] = useState<string>('');
  const [submission, setSubmission] = useState<FileData[]>([]);
  const [reference, setReference] = useState<FileData[]>([]);
  const [brandFiles, setBrandFiles] = useState<BrandFile[]>([]);
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<ComplianceResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
  };

  // Global Paste Listener
  useEffect(() => {
    const handleGlobalPaste = (e: ClipboardEvent) => {
        // 1. Ignore if user is typing in a text field
        if (
            document.activeElement?.tagName === 'TEXTAREA' || 
            document.activeElement?.tagName === 'INPUT'
        ) {
            return;
        }

        // 2. Ignore if user is pasting into a specific upload zone (handled by FileUpload)
        if (document.activeElement?.closest('[data-upload-zone]')) {
            return;
        }

        const items = e.clipboardData?.items;
        if (!items) return;

        let imageFound = false;
        const newFiles: File[] = [];

        for (let i = 0; i < items.length; i++) {
            if (items[i].type.indexOf("image") !== -1) {
                imageFound = true;
                const file = items[i].getAsFile();
                if (file) newFiles.push(file);
            }
        }

        if (newFiles.length > 0) {
            e.preventDefault();
            
            // Limit check handled in loop, but here we process batch
            const processedFiles: FileData[] = [];
            let processedCount = 0;
            
            newFiles.forEach(file => {
                 if (file.size > 5 * 1024 * 1024) {
                     showToast("An image was skipped (exceeds 5MB)", 'error');
                     processedCount++; // count as processed to finish loop
                     return;
                 }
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
                    
                    if (processedCount === newFiles.length) {
                        setSubmission(prev => [...prev, ...processedFiles]);
                        showToast(`${processedFiles.length} image(s) pasted to Submission`, 'success');
                    }
                 };
                 reader.readAsDataURL(file);
            });
            return;
        }

        if (!imageFound && e.clipboardData?.types.includes('Files')) {
             showToast("Clipboard does not contain a supported image", 'error');
        }
    };

    window.addEventListener('paste', handleGlobalPaste);
    return () => window.removeEventListener('paste', handleGlobalPaste);
  }, []);

  // Auto-dismiss toast
  useEffect(() => {
    if (toast) {
        const timer = setTimeout(() => setToast(null), 3000);
        return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleAnalyze = async () => {
    if (!brief || submission.length === 0) {
      setError("Please provide a Brief and at least one Submission Image.");
      return;
    }
    setError(null);
    setIsAnalyzing(true);
    setResult(null);

    try {
      const submissionBase64s = submission.map(s => s.base64);
      const referenceBase64s = reference.map(r => r.base64);

      const data = await analyzeCompliance(
        brief,
        submissionBase64s,
        referenceBase64s,
        brandFiles
      );
      setResult(data);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred during analysis.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 p-4 md:p-8 relative">
      {/* Toast Notification */}
      {toast && (
        <div className={`fixed top-5 right-5 z-50 px-4 py-2 rounded-lg shadow-2xl font-medium text-sm transition-all transform animate-fade-in-down flex items-center gap-2
            ${toast.type === 'success' ? 'bg-indigo-600 text-white' : 'bg-red-600 text-white'}
        `}>
            {toast.type === 'success' ? (
                 <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
            ) : (
                 <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            )}
            {toast.message}
        </div>
      )}

      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <header className="mb-10 text-center md:text-left border-b border-slate-800 pb-6">
          <h1 className="text-3xl md:text-4xl font-black tracking-tight text-white mb-2">
            Brief<span className="text-indigo-500">Compliance</span>Engine
          </h1>
          <p className="text-slate-400 max-w-2xl text-sm md:text-base">
            This tool does NOT judge creativity. It judges obedience. 
            Upload your brief, brand guidelines, and creative to verify strict adherence to atomic requirements.
          </p>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* LEFT COLUMN: INPUTS */}
          <div className="lg:col-span-5 space-y-8">
            
            {/* 1. Brief Input */}
            <section className="bg-slate-900 rounded-xl p-6 border border-slate-800">
              <h2 className="text-lg font-bold text-white mb-4 flex items-center">
                <span className="bg-indigo-600 text-white text-xs rounded-full w-6 h-6 flex items-center justify-center mr-2">1</span>
                The Brief
              </h2>
              <textarea
                className="w-full h-48 bg-slate-800 border-slate-700 text-slate-200 rounded-lg p-4 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
                placeholder="Paste your creative brief here. Be specific about constraints, copy, and visual requirements..."
                value={brief}
                onChange={(e) => setBrief(e.target.value)}
              />
            </section>

             {/* 2. Brand Context (New) */}
             <section className="bg-slate-900 rounded-xl p-6 border border-slate-800">
              <h2 className="text-lg font-bold text-white mb-4 flex items-center">
                <span className="bg-pink-600 text-white text-xs rounded-full w-6 h-6 flex items-center justify-center mr-2">2</span>
                Brand Authority
              </h2>
              <DocumentUpload 
                files={brandFiles}
                onChange={setBrandFiles}
              />
            </section>

            {/* 3. Assets */}
            <section className="bg-slate-900 rounded-xl p-6 border border-slate-800">
              <h2 className="text-lg font-bold text-white mb-4 flex items-center">
                <span className="bg-indigo-600 text-white text-xs rounded-full w-6 h-6 flex items-center justify-center mr-2">3</span>
                Creative Assets
              </h2>
              
              <FileUpload 
                label="Submission Images (Creative)"
                placeholder="Add creative images"
                required
                value={submission}
                onChange={setSubmission}
                onNotification={showToast}
                maxFiles={5}
              />

              <div className="border-t border-slate-800 my-6"></div>

              <FileUpload 
                label="Reference Images (Optional)"
                placeholder="Add reference images"
                value={reference}
                onChange={setReference}
                onNotification={showToast}
                maxFiles={5}
              />
            </section>

            {/* Action Button */}
            <button
              onClick={handleAnalyze}
              disabled={isAnalyzing || !brief || submission.length === 0}
              className={`w-full py-4 px-6 rounded-lg font-bold text-lg tracking-wide transition-all shadow-lg
                ${isAnalyzing 
                  ? 'bg-slate-700 text-slate-400 cursor-not-allowed' 
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white hover:shadow-indigo-500/20 active:scale-[0.98]'}
              `}
            >
              {isAnalyzing ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Running Compliance Checks...
                </span>
              ) : (
                "RUN COMPLIANCE CHECK"
              )}
            </button>

            {error && (
              <div className="p-4 bg-red-900/20 border border-red-500/50 rounded-lg text-red-400 text-sm">
                <strong>Error:</strong> {error}
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: RESULTS */}
          <div className="lg:col-span-7">
            {result ? (
              <div className="animate-fade-in-up">
                <ScoreCard result={result} />
                
                <div className="bg-slate-900 rounded-xl border border-slate-800 p-6">
                  <h3 className="text-xl font-bold text-white mb-6 border-b border-slate-800 pb-4">
                    Compliance Breakdown
                  </h3>
                  
                  {result.checks.length > 0 ? (
                    <div className="space-y-8">
                      {/* 1. BRAND VIOLATIONS (Highest Priority) */}
                      {result.checks.some(c => c.category === 'BRAND_RULE' && c.status === 'FAIL') && (
                        <div>
                           <h4 className="text-sm font-bold text-pink-500 uppercase tracking-wider mb-3 flex items-center">
                             <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                             Critical Brand Violations
                           </h4>
                           <Checklist checks={result.checks.filter(c => c.category === 'BRAND_RULE' && c.status === 'FAIL')} />
                        </div>
                      )}

                      {/* 2. OTHER FAILURES */}
                      <div>
                        <h4 className="text-sm font-bold text-red-400 uppercase tracking-wider mb-3">Brief Misses / Failures</h4>
                        <Checklist checks={result.checks.filter(c => c.status === 'FAIL' && c.category !== 'BRAND_RULE')} />
                        {result.checks.filter(c => c.status === 'FAIL' && c.category !== 'BRAND_RULE').length === 0 && !result.checks.some(c => c.category === 'BRAND_RULE' && c.status === 'FAIL') && (
                          <p className="text-xs text-slate-500 italic ml-2">No critical failures.</p>
                        )}
                      </div>

                      {/* 3. PARTIAL */}
                      <div>
                        <h4 className="text-sm font-bold text-yellow-400 uppercase tracking-wider mb-3">Partial / Weak</h4>
                        <Checklist checks={result.checks.filter(c => c.status === 'PARTIAL')} />
                        {result.checks.filter(c => c.status === 'PARTIAL').length === 0 && (
                          <p className="text-xs text-slate-500 italic ml-2">None.</p>
                        )}
                      </div>

                      {/* 4. PASS */}
                      <div>
                        <h4 className="text-sm font-bold text-green-400 uppercase tracking-wider mb-3">Correctly Executed</h4>
                        <Checklist checks={result.checks.filter(c => c.status === 'PASS')} />
                      </div>
                    </div>
                  ) : (
                    <p className="text-slate-500">No atomic checks generated. Try refining the brief.</p>
                  )}
                </div>
              </div>
            ) : (
              // Empty State
              <div className="h-full flex flex-col items-center justify-center p-12 bg-slate-900/30 border-2 border-dashed border-slate-800 rounded-xl text-center">
                <div className="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center mb-6">
                  <svg className="w-10 h-10 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                  </svg>
                </div>
                <h3 className="text-xl font-medium text-slate-300 mb-2">Ready for Analysis</h3>
                <p className="text-slate-500 max-w-sm">
                  Upload your assets and hit the run button to let the AI decompose your brief and check your creative work.
                </p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;