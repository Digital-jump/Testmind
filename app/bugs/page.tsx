'use client';

import { useState } from 'react';
import { useStore, BugStatus, BugSeverity } from '@/store/useStore';
import { Bug, AlertTriangle, AlertCircle, Info, CheckCircle2, Clock, XCircle, Zap, Globe, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { GoogleGenAI } from '@google/genai';
import Markdown from 'react-markdown';

export default function BugTracking() {
  const { bugs, updateBugStatus } = useStore();
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [searchingId, setSearchingId] = useState<string | null>(null);
  const [aiInsights, setAiInsights] = useState<Record<string, string>>({});

  const handleQuickAnalysis = async (bug: any) => {
    setAnalyzingId(bug.id);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite-preview',
        contents: `Analyze this bug quickly and suggest 2-3 potential fixes. Keep it very brief.
        Title: ${bug.title}
        Description: ${bug.description}
        Steps: ${bug.stepsToReproduce.join(', ')}
        Root Cause: ${bug.rootCauseAnalysis}`,
      });
      setAiInsights(prev => ({ ...prev, [bug.id]: response.text || 'No insights generated.' }));
    } catch (error) {
      console.error('Error analyzing bug:', error);
      setAiInsights(prev => ({ ...prev, [bug.id]: 'Failed to analyze bug.' }));
    } finally {
      setAnalyzingId(null);
    }
  };

  const handleWebSearch = async (bug: any) => {
    setSearchingId(bug.id);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Search the web for solutions to this software bug and summarize the best approach.
        Title: ${bug.title}
        Description: ${bug.description}
        Root Cause: ${bug.rootCauseAnalysis}`,
        config: {
          tools: [{ googleSearch: {} }],
        }
      });
      setAiInsights(prev => ({ ...prev, [bug.id]: response.text || 'No search results found.' }));
    } catch (error) {
      console.error('Error searching web:', error);
      setAiInsights(prev => ({ ...prev, [bug.id]: 'Failed to search the web.' }));
    } finally {
      setSearchingId(null);
    }
  };

  const getSeverityIcon = (severity: BugSeverity) => {
    switch (severity) {
      case 'critical': return <AlertTriangle className="w-5 h-5 text-red-600" />;
      case 'high': return <AlertCircle className="w-5 h-5 text-orange-500" />;
      case 'medium': return <AlertCircle className="w-5 h-5 text-yellow-500" />;
      case 'low': return <Info className="w-5 h-5 text-blue-500" />;
    }
  };

  const getStatusBadge = (status: BugStatus) => {
    switch (status) {
      case 'open': return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">Open</span>;
      case 'in-progress': return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">In Progress</span>;
      case 'resolved': return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">Resolved</span>;
      case 'closed': return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800">Closed</span>;
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Bug Tracking</h1>
        <p className="text-slate-500 mt-2">Manage and track automatically generated bugs from failed tests.</p>
      </div>

      <div className="bg-white shadow-sm rounded-xl border border-slate-200 overflow-hidden">
        <ul className="divide-y divide-slate-200">
          {bugs.length === 0 ? (
            <li className="p-8 text-center text-slate-500">
              No bugs reported yet. Run some tests to generate bugs.
            </li>
          ) : (
            bugs.map((bug) => (
              <li key={bug.id} className="p-6 hover:bg-slate-50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4 flex-1">
                    <div className="mt-1">{getSeverityIcon(bug.severity)}</div>
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <h3 className="text-lg font-semibold text-slate-900">{bug.title}</h3>
                        {getStatusBadge(bug.status)}
                        <span className="text-xs text-slate-400">
                          {format(new Date(bug.createdAt), 'MMM d, yyyy HH:mm')}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 mt-2">{bug.description}</p>
                      
                      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                          <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Steps to Reproduce</h4>
                          <ol className="list-decimal list-inside text-sm text-slate-700 space-y-1">
                            {bug.stepsToReproduce.map((step, i) => <li key={i}>{step}</li>)}
                          </ol>
                        </div>
                        <div className="bg-red-50 p-4 rounded-lg border border-red-100">
                          <h4 className="text-xs font-semibold text-red-600 uppercase tracking-wider mb-2">Root Cause Analysis</h4>
                          <p className="text-sm text-red-800">{bug.rootCauseAnalysis}</p>
                        </div>
                      </div>

                      <div className="mt-4 flex gap-3">
                        <button
                          onClick={() => handleQuickAnalysis(bug)}
                          disabled={analyzingId === bug.id}
                          className="inline-flex items-center px-3 py-1.5 border border-indigo-200 text-xs font-medium rounded-md text-indigo-700 bg-indigo-50 hover:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
                        >
                          {analyzingId === bug.id ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Zap className="w-3.5 h-3.5 mr-1.5" />}
                          Quick AI Analysis
                        </button>
                        <button
                          onClick={() => handleWebSearch(bug)}
                          disabled={searchingId === bug.id}
                          className="inline-flex items-center px-3 py-1.5 border border-slate-200 text-xs font-medium rounded-md text-slate-700 bg-white hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-slate-500 disabled:opacity-50"
                        >
                          {searchingId === bug.id ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Globe className="w-3.5 h-3.5 mr-1.5" />}
                          Search Web for Fixes
                        </button>
                      </div>

                      {aiInsights[bug.id] && (
                        <div className="mt-4 bg-indigo-50/50 p-4 rounded-lg border border-indigo-100">
                          <h4 className="text-xs font-semibold text-indigo-800 uppercase tracking-wider mb-2 flex items-center">
                            <Zap className="w-3 h-3 mr-1" /> AI Insights
                          </h4>
                          <div className="text-sm text-indigo-900 prose prose-sm max-w-none prose-p:leading-relaxed">
                            <Markdown>{aiInsights[bug.id]}</Markdown>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex flex-col gap-2 ml-6 min-w-[140px]">
                    <label className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Update Status</label>
                    <select
                      value={bug.status}
                      onChange={(e) => updateBugStatus(bug.id, e.target.value as BugStatus)}
                      className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-slate-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                    >
                      <option value="open">Open</option>
                      <option value="in-progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>
                </div>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
