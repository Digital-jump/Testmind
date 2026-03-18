'use client';

import { useStore, TestStatus } from '@/store/useStore';
import { PlayCircle, CheckCircle2, XCircle, Clock, Bug, ExternalLink, Filter, History, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';

export default function TestExecution() {
  const { tests, updateTestStatus, simulateTestExecution } = useStore();
  const [isSimulating, setIsSimulating] = useState(false);
  const [filter, setFilter] = useState<'all' | 'pending' | 'passed' | 'failed'>('all');
  const [expandedHistory, setExpandedHistory] = useState<Set<string>>(new Set());

  const filteredTests = tests.filter(t => filter === 'all' || t.status === filter);

  const toggleHistory = (id: string) => {
    setExpandedHistory(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSimulate = () => {
    setIsSimulating(true);
    // Add a small delay for visual effect
    setTimeout(() => {
      simulateTestExecution();
      setIsSimulating(false);
    }, 1500);
  };

  const getStatusIcon = (status: TestStatus) => {
    switch (status) {
      case 'passed': return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
      case 'failed': return <XCircle className="w-5 h-5 text-red-500" />;
      default: return <Clock className="w-5 h-5 text-slate-400" />;
    }
  };

  const getStatusBadge = (status: TestStatus) => {
    switch (status) {
      case 'passed': return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">Passed</span>;
      case 'failed': return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">Failed</span>;
      default: return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800">Pending</span>;
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Test Execution</h1>
          <p className="text-slate-500 mt-2">Execute test cases manually or simulate automated runs.</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex bg-slate-100 p-1 rounded-lg">
            {(['all', 'pending', 'passed', 'failed'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-1.5 text-sm font-medium rounded-md capitalize transition-colors ${
                  filter === f
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <button
            onClick={handleSimulate}
            disabled={isSimulating || tests.filter(t => t.status === 'pending').length === 0}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSimulating ? (
              <span className="flex items-center">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Running Tests...
              </span>
            ) : (
              <span className="flex items-center">
                <PlayCircle className="w-5 h-5 mr-2" />
                Simulate Execution
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="bg-white shadow-sm rounded-xl border border-slate-200 overflow-hidden">
        <ul className="divide-y divide-slate-200">
          {filteredTests.length === 0 ? (
            <li className="p-8 text-center text-slate-500">
              No tests found for the selected filter.
              {filter === 'all' && (
                <div className="mt-4">
                  <Link href="/generate" className="text-indigo-600 hover:text-indigo-500 font-medium">
                    Go to Test Generation &rarr;
                  </Link>
                </div>
              )}
            </li>
          ) : (
            filteredTests.map((test) => (
              <li key={test.id} className="p-6 hover:bg-slate-50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className="mt-1">{getStatusIcon(test.status)}</div>
                    <div>
                      <div className="flex items-center gap-3">
                        <h3 className="text-lg font-semibold text-slate-900">{test.title}</h3>
                        {getStatusBadge(test.status)}
                      </div>
                      <p className="text-sm text-slate-500 mt-1">{test.description}</p>
                      
                      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="bg-slate-50 p-3 rounded-md border border-slate-100">
                          <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Steps</h4>
                          <ol className="list-decimal list-inside text-sm text-slate-700 space-y-1">
                            {test.steps.map((step, i) => <li key={i}>{step}</li>)}
                          </ol>
                        </div>
                        <div className="bg-slate-50 p-3 rounded-md border border-slate-100">
                          <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Expected Result</h4>
                          <p className="text-sm text-slate-700">{test.expectedResult}</p>
                        </div>
                      </div>

                      {test.linkedBugId && (
                        <div className="mt-4 flex items-center gap-2 text-sm text-red-600 bg-red-50 px-3 py-2 rounded-md border border-red-100 w-fit">
                          <Bug className="w-4 h-4" />
                          <span>Auto-generated bug linked.</span>
                          <Link href="/bugs" className="font-medium hover:underline flex items-center ml-2">
                            View Bug <ExternalLink className="w-3 h-3 ml-1" />
                          </Link>
                        </div>
                      )}

                      {test.history && test.history.length > 0 && (
                        <div className="mt-4">
                          <button 
                            onClick={() => toggleHistory(test.id)}
                            className="flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-800 font-medium"
                          >
                            <History className="w-4 h-4" />
                            {expandedHistory.has(test.id) ? 'Hide History' : 'View Execution History'}
                            {expandedHistory.has(test.id) ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                          
                          {expandedHistory.has(test.id) && (
                            <div className="mt-3 bg-white border border-slate-200 rounded-lg overflow-hidden">
                              <table className="min-w-full divide-y divide-slate-200">
                                <thead className="bg-slate-50">
                                  <tr>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Date</th>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Status</th>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Linked Bug</th>
                                  </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-slate-200">
                                  {test.history.map((record) => (
                                    <tr key={record.id}>
                                      <td className="px-4 py-2 whitespace-nowrap text-sm text-slate-500">
                                        {format(new Date(record.executedAt), 'MMM d, yyyy HH:mm:ss')}
                                      </td>
                                      <td className="px-4 py-2 whitespace-nowrap">
                                        {getStatusBadge(record.status)}
                                      </td>
                                      <td className="px-4 py-2 whitespace-nowrap text-sm text-slate-500">
                                        {record.linkedBugId ? (
                                          <Link href="/bugs" className="text-indigo-600 hover:underline flex items-center">
                                            <Bug className="w-3 h-3 mr-1" /> View Bug
                                          </Link>
                                        ) : '-'}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex flex-col gap-2 ml-4">
                    <button
                      onClick={() => updateTestStatus(test.id, 'passed')}
                      disabled={test.status === 'passed'}
                      className="inline-flex items-center justify-center px-3 py-1.5 border border-slate-300 shadow-sm text-sm font-medium rounded-md text-slate-700 bg-white hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4 mr-1.5 text-emerald-500" />
                      Pass
                    </button>
                    <button
                      onClick={() => updateTestStatus(test.id, 'failed')}
                      disabled={test.status === 'failed'}
                      className="inline-flex items-center justify-center px-3 py-1.5 border border-slate-300 shadow-sm text-sm font-medium rounded-md text-slate-700 bg-white hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
                    >
                      <XCircle className="w-4 h-4 mr-1.5 text-red-500" />
                      Fail
                    </button>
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
