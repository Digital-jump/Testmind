'use client';

import { useState } from 'react';
import { useStore, BugSeverity } from '@/store/useStore';
import { CheckSquare, Plus, CheckCircle2, Circle, Users, ShieldCheck, XCircle, Bug, ExternalLink } from 'lucide-react';
import Link from 'next/link';

export default function UatManagement() {
  const { uatScenarios, addUatScenario, toggleUatSignOff, rejectUatScenario, bugs, addBug } = useStore();
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newScenario, setNewScenario] = useState('');

  const [rejectingUatId, setRejectingUatId] = useState<string | null>(null);
  const [bugSelectionMode, setBugSelectionMode] = useState<'existing' | 'new'>('existing');
  const [selectedBugId, setSelectedBugId] = useState('');
  const [newBugTitle, setNewBugTitle] = useState('');
  const [newBugDesc, setNewBugDesc] = useState('');
  const [newBugSeverity, setNewBugSeverity] = useState<BugSeverity>('high');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newScenario) return;
    addUatScenario({
      title: newTitle,
      businessScenario: newScenario,
    });
    setNewTitle('');
    setNewScenario('');
    setIsAdding(false);
  };

  const handleRejectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingUatId) return;

    let bugIdToLink = selectedBugId;

    if (bugSelectionMode === 'new') {
      if (!newBugTitle || !newBugDesc) return;
      bugIdToLink = crypto.randomUUID();
      addBug({
        id: bugIdToLink,
        title: newBugTitle,
        description: newBugDesc,
        stepsToReproduce: ['Found during UAT testing.'],
        rootCauseAnalysis: 'Pending investigation.',
        severity: newBugSeverity,
        status: 'open',
      });
    }

    rejectUatScenario(rejectingUatId, bugIdToLink || undefined);
    setRejectingUatId(null);
    setSelectedBugId('');
    setNewBugTitle('');
    setNewBugDesc('');
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved': return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">Approved</span>;
      case 'rejected': return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">Rejected</span>;
      default: return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">Pending Sign-off</span>;
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">UAT Management</h1>
          <p className="text-slate-500 mt-2">Track client and QA sign-offs for critical business scenarios.</p>
        </div>
        <button
          onClick={() => setIsAdding(!isAdding)}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
        >
          <Plus className="-ml-1 mr-2 h-5 w-5" />
          Add Scenario
        </button>
      </div>

      {rejectingUatId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 border border-slate-200">
            <h2 className="text-xl font-bold text-slate-900 mb-4">Reject UAT Scenario</h2>
            <p className="text-sm text-slate-500 mb-6">Please link a bug to explain why this scenario is being rejected.</p>
            
            <form onSubmit={handleRejectSubmit} className="space-y-4">
              <div className="flex gap-4 border-b border-slate-200 pb-4">
                <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                  <input type="radio" checked={bugSelectionMode === 'existing'} onChange={() => setBugSelectionMode('existing')} className="text-indigo-600 focus:ring-indigo-500" />
                  Select Existing Bug
                </label>
                <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                  <input type="radio" checked={bugSelectionMode === 'new'} onChange={() => setBugSelectionMode('new')} className="text-indigo-600 focus:ring-indigo-500" />
                  Create New Bug
                </label>
              </div>

              {bugSelectionMode === 'existing' ? (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Select Bug</label>
                  <select 
                    value={selectedBugId} 
                    onChange={(e) => setSelectedBugId(e.target.value)}
                    className="w-full border border-slate-300 rounded-md shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  >
                    <option value="">-- No bug linked --</option>
                    {bugs.map(b => (
                      <option key={b.id} value={b.id}>{b.title} ({b.status})</option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Bug Title</label>
                    <input type="text" required value={newBugTitle} onChange={(e) => setNewBugTitle(e.target.value)} className="w-full border border-slate-300 rounded-md shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                    <textarea required rows={2} value={newBugDesc} onChange={(e) => setNewBugDesc(e.target.value)} className="w-full border border-slate-300 rounded-md shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Severity</label>
                    <select value={newBugSeverity} onChange={(e) => setNewBugSeverity(e.target.value as BugSeverity)} className="w-full border border-slate-300 rounded-md shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm">
                      <option value="critical">Critical</option>
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setRejectingUatId(null)} className="px-4 py-2 border border-slate-300 shadow-sm text-sm font-medium rounded-md text-slate-700 bg-white hover:bg-slate-50">Cancel</button>
                <button type="submit" className="px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-red-600 hover:bg-red-700">Reject Scenario</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isAdding && (
        <form onSubmit={handleAdd} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">New UAT Scenario</h2>
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-slate-700">Scenario Title</label>
              <input
                type="text"
                id="title"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="mt-1 block w-full border border-slate-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                placeholder="e.g., End-to-End Checkout"
                required
              />
            </div>
            <div>
              <label htmlFor="scenario" className="block text-sm font-medium text-slate-700">Business Scenario Description</label>
              <textarea
                id="scenario"
                rows={3}
                value={newScenario}
                onChange={(e) => setNewScenario(e.target.value)}
                className="mt-1 block w-full border border-slate-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                placeholder="Describe the business flow..."
                required
              />
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="inline-flex items-center px-4 py-2 border border-slate-300 shadow-sm text-sm font-medium rounded-md text-slate-700 bg-white hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              Save Scenario
            </button>
          </div>
        </form>
      )}

      <div className="bg-white shadow-sm rounded-xl border border-slate-200 overflow-hidden">
        <ul className="divide-y divide-slate-200">
          {uatScenarios.length === 0 ? (
            <li className="p-8 text-center text-slate-500">
              No UAT scenarios defined. Add one to get started.
            </li>
          ) : (
            uatScenarios.map((scenario) => (
              <li key={scenario.id} className="p-6 hover:bg-slate-50 transition-colors">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <h3 className="text-lg font-semibold text-slate-900">{scenario.title}</h3>
                      {getStatusBadge(scenario.status)}
                    </div>
                    <p className="text-sm text-slate-600 mt-2">{scenario.businessScenario}</p>
                  </div>
                  
                  <div className="flex items-center gap-6 bg-slate-50 p-4 rounded-lg border border-slate-100">
                    <div className="flex flex-col items-center gap-2">
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                        <Users className="w-4 h-4" /> Client Sign-off
                      </span>
                      <button
                        onClick={() => toggleUatSignOff(scenario.id, 'client')}
                        className={`flex items-center justify-center w-10 h-10 rounded-full transition-colors ${
                          scenario.clientSignOff 
                            ? 'bg-emerald-100 text-emerald-600 hover:bg-emerald-200' 
                            : 'bg-slate-200 text-slate-400 hover:bg-slate-300'
                        }`}
                      >
                        {scenario.clientSignOff ? <CheckCircle2 className="w-6 h-6" /> : <Circle className="w-6 h-6" />}
                      </button>
                    </div>
                    
                    <div className="w-px h-12 bg-slate-200"></div>
                    
                    <div className="flex flex-col items-center gap-2">
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                        <ShieldCheck className="w-4 h-4" /> QA Sign-off
                      </span>
                      <button
                        onClick={() => toggleUatSignOff(scenario.id, 'qa')}
                        className={`flex items-center justify-center w-10 h-10 rounded-full transition-colors ${
                          scenario.qaSignOff 
                            ? 'bg-emerald-100 text-emerald-600 hover:bg-emerald-200' 
                            : 'bg-slate-200 text-slate-400 hover:bg-slate-300'
                        }`}
                      >
                        {scenario.qaSignOff ? <CheckCircle2 className="w-6 h-6" /> : <Circle className="w-6 h-6" />}
                      </button>
                    </div>

                    <div className="w-px h-12 bg-slate-200"></div>

                    <div className="flex flex-col items-center gap-2">
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                        Reject
                      </span>
                      <button
                        onClick={() => setRejectingUatId(scenario.id)}
                        className="flex items-center justify-center w-10 h-10 rounded-full transition-colors bg-slate-200 text-slate-400 hover:bg-red-100 hover:text-red-600"
                      >
                        <XCircle className="w-6 h-6" />
                      </button>
                    </div>
                  </div>
                </div>

                {scenario.linkedBugIds && scenario.linkedBugIds.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-slate-100">
                    <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1">
                      <Bug className="w-4 h-4" /> Linked Bugs
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {scenario.linkedBugIds.map(bugId => {
                        const bug = bugs.find(b => b.id === bugId);
                        if (!bug) return null;
                        return (
                          <Link key={bugId} href="/bugs" className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-red-50 text-red-700 border border-red-100 hover:bg-red-100 transition-colors">
                            {bug.title} <ExternalLink className="w-3 h-3 ml-1" />
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
