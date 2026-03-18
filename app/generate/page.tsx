'use client';

import { useState } from 'react';
import { useStore, BugSeverity } from '@/store/useStore';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import { Loader2, Globe, PlusCircle, CheckCircle2, MessageSquare, Layers, AlertTriangle } from 'lucide-react';

type GenerationMode = 'url' | 'prompt' | 'combined';

export default function TestGeneration() {
  const [mode, setMode] = useState<GenerationMode>('url');
  const [url, setUrl] = useState('');
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedTests, setGeneratedTests] = useState<any[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const { addTest } = useStore();
  const [addedIds, setAddedIds] = useState<Set<number>>(new Set());

  const handleGenerate = async () => {
    if ((mode === 'url' || mode === 'combined') && !url) return;
    if ((mode === 'prompt' || mode === 'combined') && !prompt) return;
    
    setIsGenerating(true);
    setGeneratedTests([]);
    setAddedIds(new Set());
    setErrorMsg(null);

    try {
      let contentToAnalyze = '';

      if (mode === 'url' || mode === 'combined') {
        const scrapeRes = await fetch(`/api/scrape?url=${encodeURIComponent(url)}`);
        
        const contentType = scrapeRes.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
          const text = await scrapeRes.text();
          console.error('Scrape API returned non-JSON:', text.substring(0, 500));
          throw new Error('Failed to scrape the URL. The scraping service returned an invalid response.');
        }

        if (!scrapeRes.ok) {
          if (scrapeRes.status === 400) throw new Error('Invalid URL provided.');
          if (scrapeRes.status === 500) throw new Error('Failed to scrape the URL. The site might be blocking our scraper or is unreachable.');
          throw new Error(`Scraping failed with status ${scrapeRes.status}`);
        }
        
        const { text } = await scrapeRes.json();
        contentToAnalyze += `Webpage Content:\n${text}\n\n`;
      }

      if (mode === 'prompt' || mode === 'combined') {
        contentToAnalyze += `Testing Requirements:\n${prompt}\n\n`;
      }

      let response;
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY });
        response = await ai.models.generateContent({
          model: 'gemini-3.1-pro-preview',
          contents: `Analyze the following context and generate 15-30 comprehensive test cases for it.
          Detect features like login forms, payment systems, APIs, and security risks if applicable.
          
          Context:
          ${contentToAnalyze}`,
          config: {
            systemInstruction: 'You are an expert QA engineer. Generate realistic, detailed test cases based on the provided context. Ensure you provide between 15 and 30 test cases.',
            thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING, description: 'A concise title for the test case' },
                  description: { type: Type.STRING, description: 'A brief description of what the test verifies' },
                  steps: { 
                    type: Type.ARRAY, 
                    items: { type: Type.STRING },
                    description: 'Step-by-step instructions to execute the test'
                  },
                  expectedResult: { type: Type.STRING, description: 'The expected outcome of the test' },
                  severity: { 
                    type: Type.STRING, 
                    enum: ['low', 'medium', 'high', 'critical'],
                    description: 'The severity of the test case if it fails'
                  }
                },
                required: ['title', 'description', 'steps', 'expectedResult', 'severity']
              }
            }
          }
        });
      } catch (apiError: any) {
        console.error('Gemini API Error:', apiError);
        if (apiError.message && apiError.message.includes('is not valid JSON')) {
          throw new Error('The AI service is currently unavailable or returned an invalid response. Please try again later.');
        }
        throw new Error(`AI Generation failed: ${apiError.message || 'Unknown error'}`);
      }

      const responseText = response.text || '[]';
      let tests;
      try {
        tests = JSON.parse(responseText);
      } catch (e) {
        throw new Error('The AI model returned an invalid response format. Please try again.');
      }
      
      if (!Array.isArray(tests)) {
        throw new Error('The AI model did not return a list of test cases.');
      }
      
      setGeneratedTests(tests);
    } catch (error: any) {
      console.error('Generation error:', error);
      setErrorMsg(error.message || 'An unexpected error occurred during generation.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAddTest = (test: any, index: number) => {
    addTest({
      title: test.title,
      description: test.description,
      steps: test.steps,
      expectedResult: test.expectedResult,
      severity: test.severity as BugSeverity,
      sourceUrl: mode === 'url' || mode === 'combined' ? url : undefined
    });
    setAddedIds(prev => new Set(prev).add(index));
  };

  const isGenerateDisabled = isGenerating || 
    (mode === 'url' && !url) || 
    (mode === 'prompt' && !prompt) || 
    (mode === 'combined' && (!url || !prompt));

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Smart Test Generation</h1>
        <p className="text-slate-500 mt-2">Automatically generate comprehensive test cases by analyzing webpages or plain English requirements.</p>
      </div>

      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-6">
        
        {/* Mode Selector */}
        <div className="flex space-x-4 border-b border-slate-200 pb-4">
          <button
            onClick={() => setMode('url')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${mode === 'url' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'}`}
          >
            <Globe className="w-4 h-4" /> URL Analysis
          </button>
          <button
            onClick={() => setMode('prompt')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${mode === 'prompt' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'}`}
          >
            <MessageSquare className="w-4 h-4" /> Prompt-Based
          </button>
          <button
            onClick={() => setMode('combined')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${mode === 'combined' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'}`}
          >
            <Layers className="w-4 h-4" /> Combined
          </button>
        </div>

        <div className="space-y-4">
          {(mode === 'url' || mode === 'combined') && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Target URL</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Globe className="h-5 w-5 text-slate-400" />
                </div>
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="block w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  disabled={isGenerating}
                />
              </div>
            </div>
          )}

          {(mode === 'prompt' || mode === 'combined') && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Testing Requirements</label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe the features, user flows, or specific edge cases you want to test..."
                rows={4}
                className="block w-full p-3 border border-slate-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                disabled={isGenerating}
              />
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div className="text-sm text-red-800">
              <span className="font-semibold">Generation Failed: </span>
              {errorMsg}
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <button
            onClick={handleGenerate}
            disabled={isGenerateDisabled}
            className="inline-flex items-center px-6 py-2.5 border border-transparent text-sm font-medium rounded-lg shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isGenerating ? (
              <>
                <Loader2 className="animate-spin -ml-1 mr-2 h-5 w-5" />
                Analyzing & Generating...
              </>
            ) : (
              'Generate Tests'
            )}
          </button>
        </div>
      </div>

      {generatedTests.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-slate-900">Generated Test Cases ({generatedTests.length})</h2>
            <button
              onClick={() => {
                generatedTests.forEach((test, index) => {
                  if (!addedIds.has(index)) handleAddTest(test, index);
                });
              }}
              className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
            >
              Add All to Suite
            </button>
          </div>
          <div className="grid gap-6">
            {generatedTests.map((test, index) => (
              <div key={index} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm relative overflow-hidden">
                <div className={`absolute top-0 left-0 w-1 h-full ${
                  test.severity === 'critical' ? 'bg-red-600' :
                  test.severity === 'high' ? 'bg-orange-500' :
                  test.severity === 'medium' ? 'bg-yellow-500' : 'bg-blue-500'
                }`}></div>
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <div className="flex items-center gap-3">
                      <h3 className="text-lg font-semibold text-slate-900">{test.title}</h3>
                      <span className={`px-2 py-0.5 rounded text-xs font-medium uppercase tracking-wider ${
                        test.severity === 'critical' ? 'bg-red-100 text-red-800' :
                        test.severity === 'high' ? 'bg-orange-100 text-orange-800' :
                        test.severity === 'medium' ? 'bg-yellow-100 text-yellow-800' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {test.severity}
                      </span>
                    </div>
                    <p className="text-sm text-slate-500 mt-1">{test.description}</p>
                  </div>
                  <button
                    onClick={() => handleAddTest(test, index)}
                    disabled={addedIds.has(index)}
                    className={`inline-flex items-center px-3 py-1.5 border text-sm font-medium rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors ${
                      addedIds.has(index)
                        ? 'border-emerald-200 text-emerald-700 bg-emerald-50'
                        : 'border-slate-300 text-slate-700 bg-white hover:bg-slate-50'
                    }`}
                  >
                    {addedIds.has(index) ? (
                      <>
                        <CheckCircle2 className="-ml-0.5 mr-2 h-4 w-4 text-emerald-500" />
                        Added to Suite
                      </>
                    ) : (
                      <>
                        <PlusCircle className="-ml-0.5 mr-2 h-4 w-4 text-slate-400" />
                        Add to Suite
                      </>
                    )}
                  </button>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                  <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                    <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Steps to Execute</h4>
                    <ol className="list-decimal list-inside space-y-2 text-sm text-slate-700">
                      {test.steps.map((step: string, i: number) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ol>
                  </div>
                  <div className="bg-emerald-50 p-4 rounded-lg border border-emerald-100">
                    <h4 className="text-xs font-semibold text-emerald-600 uppercase tracking-wider mb-3">Expected Result</h4>
                    <p className="text-sm text-emerald-800">{test.expectedResult}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
