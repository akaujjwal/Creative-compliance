import React from 'react';
import { ComplianceResult, Verdict } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';

interface ScoreCardProps {
  result: ComplianceResult;
}

export const ScoreCard: React.FC<ScoreCardProps> = ({ result }) => {
  const getVerdictColor = (v: Verdict) => {
    switch (v) {
      case Verdict.ACCEPT: return 'text-green-400 border-green-500/50 bg-green-500/10';
      case Verdict.REVISE: return 'text-yellow-400 border-yellow-500/50 bg-yellow-500/10';
      case Verdict.REJECT: return 'text-red-400 border-red-500/50 bg-red-500/10';
    }
  };

  // Adjusted chart data to reflect strict categories
  const chartData = [
    { name: 'Brand Compliance', score: result.scores.brandCompliance, full: 100 },
    { name: 'Brief Compliance', score: result.scores.briefCompliance, full: 100 },
    { name: 'Execution Quality', score: result.scores.executionQuality, full: 100 },
  ];

  const pieData = [
    { name: 'Score', value: result.briefFidelityScore },
    { name: 'Remaining', value: 100 - result.briefFidelityScore }
  ];

  const pieColors = result.briefFidelityScore > 85 ? ['#4ade80', '#1e293b'] : result.briefFidelityScore > 60 ? ['#facc15', '#1e293b'] : ['#f87171', '#1e293b'];

  return (
    <div className="bg-slate-800 rounded-xl p-6 mb-8 border border-slate-700 shadow-xl">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* Main Score & Verdict */}
        <div className="md:col-span-4 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-slate-700 pb-6 md:pb-0 md:pr-6">
          <div className="text-sm font-semibold text-slate-400 uppercase tracking-widest mb-4">Overall QA Score</div>
          <div className="relative h-40 w-40 mb-4">
             <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={75}
                    startAngle={90}
                    endAngle={-270}
                    dataKey="value"
                    stroke="none"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={pieColors[index % pieColors.length]} />
                    ))}
                  </Pie>
                </PieChart>
             </ResponsiveContainer>
             <div className="absolute inset-0 flex items-center justify-center flex-col">
                <span className="text-4xl font-bold text-white">{result.briefFidelityScore}</span>
                <span className="text-xs text-slate-500">/ 100</span>
             </div>
          </div>
          
          <div className={`px-6 py-2 rounded-full border-2 font-black text-xl tracking-widest ${getVerdictColor(result.verdict)}`}>
            {result.verdict}
          </div>
        </div>

        {/* Detailed Breakdown Chart */}
        <div className="md:col-span-8 pl-0 md:pl-4">
           <h3 className="text-lg font-semibold text-white mb-4">Authority Breakdown</h3>
           <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                <XAxis type="number" hide domain={[0, 100]} />
                <YAxis dataKey="name" type="category" width={120} tick={{fill: '#94a3b8', fontSize: 11, fontWeight: 500}} />
                <Tooltip 
                  cursor={{fill: '#334155', opacity: 0.2}} 
                  contentStyle={{backgroundColor: '#1e293b', borderColor: '#475569', color: '#fff'}}
                  itemStyle={{color: '#fff'}}
                />
                <Bar dataKey="full" stackId="a" fill="#1e293b" radius={[0, 4, 4, 0]} barSize={16} />
                <Bar dataKey="score" stackId="a" fill="#6366f1" radius={[0, 4, 4, 0]} barSize={16} className="z-10 -ml-full">
                    {
                        chartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={index === 0 ? '#ec4899' : '#6366f1'} />
                        ))
                    }
                </Bar>
              </BarChart>
            </ResponsiveContainer>
           </div>
           
           <div className="mt-4 p-4 bg-slate-900/50 rounded-lg border border-slate-700/50">
             <h4 className="text-xs font-bold text-slate-500 uppercase mb-1 flex items-center gap-2">
                <svg className="w-4 h-4 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                Final Instruction to Designer
             </h4>
             <p className="text-sm text-slate-300 leading-relaxed">{result.summary}</p>
           </div>
        </div>

      </div>
    </div>
  );
};