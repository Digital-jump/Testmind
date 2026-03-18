'use client';

import { useStore } from '@/store/useStore';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import { AlertTriangle, CheckCircle, XCircle, Activity, Bug as BugIcon, FileText, Download } from 'lucide-react';
import * as XLSX from 'xlsx';

export default function Dashboard() {
  const { tests, bugs, uatScenarios } = useStore();

  const totalTests = tests.length;
  const passedTests = tests.filter(t => t.status === 'passed').length;
  const failedTests = tests.filter(t => t.status === 'failed').length;
  const pendingTests = tests.filter(t => t.status === 'pending').length;

  const openBugs = bugs.filter(b => b.status === 'open' || b.status === 'in-progress');
  const criticalBugs = openBugs.filter(b => b.severity === 'critical').length;
  const highBugs = openBugs.filter(b => b.severity === 'high').length;

  const totalUat = uatScenarios.length;
  const approvedUat = uatScenarios.filter(s => s.status === 'approved').length;

  // Release Decision Logic
  let decision = 'GO';
  let decisionColor = 'text-emerald-600';
  let decisionBg = 'bg-emerald-100';
  let DecisionIcon = CheckCircle;
  let decisionReason = 'All quality gates passed.';

  if (criticalBugs > 0 || (totalTests > 0 && passedTests / totalTests < 0.8)) {
    decision = 'NO-GO';
    decisionColor = 'text-red-600';
    decisionBg = 'bg-red-100';
    DecisionIcon = XCircle;
    decisionReason = criticalBugs > 0 
      ? 'Critical bugs are open.' 
      : 'Pass rate is below 80%.';
  } else if (highBugs > 0 || pendingTests > 0 || approvedUat < totalUat) {
    decision = 'CONDITIONAL';
    decisionColor = 'text-amber-600';
    decisionBg = 'bg-amber-100';
    DecisionIcon = AlertTriangle;
    decisionReason = 'Pending tests, open high-severity bugs, or pending UAT sign-offs.';
  }

  const testData = [
    { name: 'Passed', value: passedTests, color: '#10b981' },
    { name: 'Failed', value: failedTests, color: '#ef4444' },
    { name: 'Pending', value: pendingTests, color: '#94a3b8' },
  ];

  const bugData = [
    { name: 'Critical', value: criticalBugs, color: '#ef4444' },
    { name: 'High', value: highBugs, color: '#f97316' },
    { name: 'Medium', value: openBugs.filter(b => b.severity === 'medium').length, color: '#eab308' },
    { name: 'Low', value: openBugs.filter(b => b.severity === 'low').length, color: '#3b82f6' },
  ];

  const handleExport = () => {
    const wb = XLSX.utils.book_new();
    
    // Format Tests
    const formattedTests = tests.map(t => ({
      ID: t.id,
      Title: t.title,
      Description: t.description,
      Steps: t.steps.join('\n'),
      'Expected Result': t.expectedResult,
      Status: t.status,
      Severity: t.severity,
      'Source URL': t.sourceUrl || 'N/A'
    }));
    const wsTests = XLSX.utils.json_to_sheet(formattedTests);
    XLSX.utils.book_append_sheet(wb, wsTests, "Test Cases");

    // Format Bugs
    const formattedBugs = bugs.map(b => ({
      ID: b.id,
      Title: b.title,
      Description: b.description,
      'Steps to Reproduce': b.stepsToReproduce.join('\n'),
      'Root Cause': b.rootCauseAnalysis,
      Severity: b.severity,
      Status: b.status,
      'Linked Test ID': b.linkedTestId || 'N/A',
      'Created At': new Date(b.createdAt).toLocaleString()
    }));
    const wsBugs = XLSX.utils.json_to_sheet(formattedBugs);
    XLSX.utils.book_append_sheet(wb, wsBugs, "Bugs");

    // Format UAT
    const formattedUat = uatScenarios.map(u => ({
      ID: u.id,
      Title: u.title,
      'Business Scenario': u.businessScenario,
      'Client Sign-Off': u.clientSignOff ? 'Yes' : 'No',
      'QA Sign-Off': u.qaSignOff ? 'Yes' : 'No',
      Status: u.status
    }));
    const wsUat = XLSX.utils.json_to_sheet(formattedUat);
    XLSX.utils.book_append_sheet(wb, wsUat, "UAT Scenarios");

    XLSX.writeFile(wb, "TestMind_QA_Report.xlsx");
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Release Readiness Dashboard</h1>
          <p className="text-slate-500 mt-2">Real-time overview of testing progress and release status.</p>
        </div>
        <button
          onClick={handleExport}
          className="inline-flex items-center px-4 py-2 border border-slate-300 shadow-sm text-sm font-medium rounded-lg text-slate-700 bg-white hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
        >
          <Download className="w-4 h-4 mr-2" />
          Export QA Report
        </button>
      </div>

      {/* Decision Banner */}
      <div className={`rounded-xl p-6 flex items-center gap-6 ${decisionBg}`}>
        <div className={`p-4 rounded-full bg-white/50 ${decisionColor}`}>
          <DecisionIcon className="w-10 h-10" />
        </div>
        <div>
          <h2 className={`text-2xl font-bold ${decisionColor}`}>Release Decision: {decision}</h2>
          <p className={`text-sm mt-1 font-medium ${decisionColor} opacity-80`}>{decisionReason}</p>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-indigo-100 text-indigo-600 rounded-lg">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Test Pass Rate</p>
            <p className="text-2xl font-bold text-slate-900">
              {totalTests > 0 ? Math.round((passedTests / totalTests) * 100) : 0}%
            </p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-red-100 text-red-600 rounded-lg">
            <BugIcon className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Open Bugs</p>
            <p className="text-2xl font-bold text-slate-900">{openBugs.length}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-100 text-emerald-600 rounded-lg">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">UAT Sign-offs</p>
            <p className="text-2xl font-bold text-slate-900">{approvedUat} / {totalUat}</p>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900 mb-6">Test Execution Status</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={testData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {testData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900 mb-6">Open Bugs by Severity</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bugData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip cursor={{fill: '#f1f5f9'}} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {bugData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent AI Activity */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
          <Activity className="w-5 h-5 text-indigo-500" />
          Recent Autonomous AI Activity
        </h3>
        <div className="space-y-4">
          {bugs.filter(b => b.rootCauseAnalysis && b.rootCauseAnalysis !== 'Pending investigation. Automated failure detected.').slice(-3).reverse().map(bug => (
            <div key={bug.id} className="p-4 bg-slate-50 rounded-lg border border-slate-100">
              <div className="flex items-center gap-2 mb-2">
                <BugIcon className="w-4 h-4 text-slate-400" />
                <span className="text-sm font-medium text-slate-700">{bug.title}</span>
              </div>
              <p className="text-sm text-slate-600 line-clamp-2">{bug.rootCauseAnalysis}</p>
            </div>
          ))}
          {bugs.filter(b => b.rootCauseAnalysis && b.rootCauseAnalysis !== 'Pending investigation. Automated failure detected.').length === 0 && (
            <p className="text-sm text-slate-500 text-center py-4">No recent AI analysis activity. Enable Auto-Pilot to automatically analyze test failures.</p>
          )}
        </div>
      </div>
    </div>
  );
}
