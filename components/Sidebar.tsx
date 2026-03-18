'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, FileText, PlayCircle, Bug, CheckSquare, Settings, Bot, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState, useEffect } from 'react';
import { useStore } from '@/store/useStore';
import { GoogleGenAI } from '@google/genai';

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Test Generation', href: '/generate', icon: FileText },
  { name: 'Test Execution', href: '/execution', icon: PlayCircle },
  { name: 'Bug Tracking', href: '/bugs', icon: Bug },
  { name: 'UAT Management', href: '/uat', icon: CheckSquare },
];

export function Sidebar() {
  const pathname = usePathname();
  const [isAutoPilot, setIsAutoPilot] = useState(false);
  const { tests, bugs, simulateTestExecution, updateBugRootCause } = useStore();

  useEffect(() => {
    if (!isAutoPilot) return;

    const interval = setInterval(async () => {
      // 1. Check for pending tests and execute them
      const hasPendingTests = tests.some(t => t.status === 'pending');
      if (hasPendingTests) {
        simulateTestExecution();
      }

      // 2. Check for bugs that need AI analysis
      const unanalyzedBugs = bugs.filter(b => b.rootCauseAnalysis === 'Pending investigation. Automated failure detected.');
      
      for (const bug of unanalyzedBugs) {
        try {
          // Mark as analyzing to prevent duplicate calls
          updateBugRootCause(bug.id, 'AI is analyzing the root cause...');
          
          const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY });
          let responseText = '';
          try {
            const response = await ai.models.generateContent({
              model: 'gemini-3.1-flash-lite-preview',
              contents: `Analyze this automated test failure and provide a concise root cause analysis.
              Test Title: ${bug.title}
              Description: ${bug.description}
              Steps: ${bug.stepsToReproduce.join(', ')}`,
            });
            responseText = response.text || 'AI analysis completed, but no insights were generated.';
          } catch (apiError: any) {
            console.error('Gemini API Error in Auto-Pilot:', apiError);
            if (apiError.message && apiError.message.includes('is not valid JSON')) {
              responseText = 'AI analysis failed: The AI service is currently unavailable. Please try again later.';
            } else {
              responseText = `AI analysis failed: ${apiError.message || 'Unknown error'}`;
            }
          }
          
          updateBugRootCause(bug.id, responseText);
        } catch (error) {
          console.error('Auto-Pilot AI Analysis Error:', error);
          updateBugRootCause(bug.id, 'AI analysis failed. Manual investigation required.');
        }
      }
    }, 5000); // Run every 5 seconds

    return () => clearInterval(interval);
  }, [isAutoPilot, tests, bugs, simulateTestExecution, updateBugRootCause]);

  return (
    <div className="flex h-full w-64 flex-col bg-slate-900 text-slate-300">
      <div className="flex h-16 items-center px-6">
        <div className="flex items-center gap-2 font-bold text-white">
          <CheckSquare className="h-6 w-6 text-indigo-500" />
          <span>TestMind AI</span>
        </div>
      </div>
      <nav className="flex-1 space-y-1 px-3 py-4">
        {navigation.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                'group flex items-center rounded-md px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-slate-800 text-white'
                  : 'hover:bg-slate-800 hover:text-white'
              )}
            >
              <item.icon
                className={cn(
                  'mr-3 h-5 w-5 flex-shrink-0',
                  isActive ? 'text-indigo-500' : 'text-slate-400 group-hover:text-indigo-400'
                )}
                aria-hidden="true"
              />
              {item.name}
            </Link>
          );
        })}
      </nav>
      
      <div className="p-4 border-t border-slate-800">
        <div className="mb-4">
          <button
            onClick={() => setIsAutoPilot(!isAutoPilot)}
            className={cn(
              "w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-300",
              isAutoPilot 
                ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.15)]" 
                : "bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white"
            )}
          >
            {isAutoPilot ? (
              <>
                <Zap className="w-4 h-4 animate-pulse text-emerald-400" />
                Auto-Pilot Active
              </>
            ) : (
              <>
                <Bot className="w-4 h-4" />
                Enable Auto-Pilot
              </>
            )}
          </button>
          {isAutoPilot && (
            <p className="text-xs text-emerald-500/70 mt-2 text-center animate-pulse">
              Autonomously executing tests & analyzing bugs
            </p>
          )}
        </div>

        <div className="flex items-center gap-3 rounded-md bg-slate-800 p-3">
          <div className="h-8 w-8 rounded-full bg-indigo-500 flex items-center justify-center text-white font-bold">
            QA
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-medium text-white">QA Team</span>
            <span className="text-xs text-slate-400">Pro Plan</span>
          </div>
        </div>
      </div>
    </div>
  );
}
