import React from 'react';
import { AtomicCheck, CheckStatus } from '../types';

interface ChecklistProps {
  checks: AtomicCheck[];
}

export const Checklist: React.FC<ChecklistProps> = ({ checks }) => {
  const getIcon = (status: CheckStatus) => {
    switch (status) {
      case CheckStatus.PASS:
        return <span className="text-green-500">✓</span>;
      case CheckStatus.FAIL:
        return <span className="text-red-500">✕</span>;
      case CheckStatus.PARTIAL:
        return <span className="text-yellow-500">!</span>;
    }
  };

  const getBorderColor = (check: AtomicCheck) => {
    // Brand Rules get special highlighting if failed
    if (check.category === 'BRAND_RULE' && check.status !== CheckStatus.PASS) {
      return 'border-pink-500/40 bg-pink-900/10';
    }

    switch (check.status) {
      case CheckStatus.PASS: return 'border-green-500/20 bg-green-900/10';
      case CheckStatus.FAIL: return 'border-red-500/20 bg-red-900/10';
      case CheckStatus.PARTIAL: return 'border-yellow-500/20 bg-yellow-900/10';
    }
  };

  const getCategoryBadge = (category: string) => {
    if (category === 'BRAND_RULE') {
      return <span className="ml-2 text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-pink-900 text-pink-200 border border-pink-700">Brand Rule</span>
    }
    return <span className="mt-2 text-[10px] text-slate-500 font-mono block">CATEGORY: {category}</span>
  };

  return (
    <div className="space-y-3">
      {checks.map((check, index) => (
        <div 
          key={index} 
          className={`p-4 rounded border ${getBorderColor(check)} flex items-start gap-3 transition-colors`}
        >
          <div className="flex-shrink-0 mt-0.5 text-lg font-bold">
            {getIcon(check.status)}
          </div>
          <div className="flex-grow">
            <div className="flex justify-between items-start mb-1">
              <h4 className="text-sm font-medium text-slate-200 flex items-center flex-wrap gap-2">
                {check.requirement}
                {check.category === 'BRAND_RULE' && (
                  <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-pink-600 text-white">
                    Brand Policy
                  </span>
                )}
              </h4>
              
              <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ml-2 flex-shrink-0
                ${check.severity === 'CRITICAL' ? 'bg-red-900 text-red-200' : 'bg-slate-700 text-slate-300'}
              `}>
                {check.severity}
              </span>
            </div>
            
            <p className="text-xs text-slate-400">
              <span className="font-semibold text-slate-500 uppercase text-[10px] tracking-wider mr-1">
                Observation:
              </span>
              {check.observation}
            </p>
            
            {/* Direct Fix Instruction */}
            {check.fix && check.status !== CheckStatus.PASS && (
                <div className="mt-3 p-3 bg-indigo-900/20 border border-indigo-500/30 rounded-md">
                    <div className="flex items-start gap-2">
                        <svg className="w-4 h-4 text-indigo-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                        <div>
                            <span className="block text-[10px] font-bold text-indigo-400 uppercase tracking-wider mb-0.5">Required Fix</span>
                            <p className="text-sm text-indigo-100 font-medium leading-snug">{check.fix}</p>
                        </div>
                    </div>
                </div>
            )}

            {check.category !== 'BRAND_RULE' && (
               <div className="mt-2 text-[10px] text-slate-500 font-mono">
                CATEGORY: {check.category}
               </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};