import { create } from 'zustand';
import { persist, createJSONStorage, StateStorage } from 'zustand/middleware';
import { get, set, del } from 'idb-keyval';
import { v4 as uuidv4 } from 'uuid';

// Custom IndexedDB storage for Zustand
const idbStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    return (await get(name)) || null;
  },
  setItem: async (name: string, value: string): Promise<void> => {
    await set(name, value);
  },
  removeItem: async (name: string): Promise<void> => {
    await del(name);
  },
};

export type TestStatus = 'pending' | 'passed' | 'failed';
export type BugSeverity = 'low' | 'medium' | 'high' | 'critical';
export type BugStatus = 'open' | 'in-progress' | 'resolved' | 'closed';

export interface ExecutionRecord {
  id: string;
  executedAt: string;
  status: TestStatus;
  linkedBugId?: string;
}

export interface TestCase {
  id: string;
  title: string;
  description: string;
  steps: string[];
  expectedResult: string;
  status: TestStatus;
  severity: BugSeverity;
  linkedBugId?: string;
  sourceUrl?: string;
  history?: ExecutionRecord[];
}

export interface Bug {
  id: string;
  title: string;
  description: string;
  stepsToReproduce: string[];
  rootCauseAnalysis: string;
  severity: BugSeverity;
  status: BugStatus;
  linkedTestId?: string;
  createdAt: string;
}

export interface UatScenario {
  id: string;
  title: string;
  businessScenario: string;
  clientSignOff: boolean;
  qaSignOff: boolean;
  status: 'pending' | 'approved' | 'rejected';
  linkedBugIds?: string[];
}

interface AppState {
  tests: TestCase[];
  bugs: Bug[];
  uatScenarios: UatScenario[];
  
  addTest: (test: Omit<TestCase, 'id' | 'status'>) => void;
  updateTestStatus: (id: string, status: TestStatus, linkedBugId?: string) => void;
  
  addBug: (bug: Omit<Bug, 'id' | 'createdAt'> & { id?: string; createdAt?: string }) => void;
  updateBugStatus: (id: string, status: BugStatus) => void;
  updateBugRootCause: (id: string, rootCause: string) => void;
  
  addUatScenario: (scenario: Omit<UatScenario, 'id' | 'status' | 'clientSignOff' | 'qaSignOff'>) => void;
  toggleUatSignOff: (id: string, type: 'client' | 'qa') => void;
  rejectUatScenario: (id: string, bugId?: string) => void;
  linkBugToUat: (uatId: string, bugId: string) => void;
  
  simulateTestExecution: () => void;
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      tests: [
        {
          id: 't1',
          title: 'User Login with Valid Credentials',
          description: 'Verify that a user can log in with valid email and password.',
          steps: ['Navigate to login page', 'Enter valid email', 'Enter valid password', 'Click Login'],
          expectedResult: 'User is redirected to dashboard',
          status: 'pending',
          severity: 'high'
        },
        {
          id: 't2',
          title: 'Password Reset Flow',
          description: 'Verify that a user can request a password reset link.',
          steps: ['Navigate to login page', 'Click Forgot Password', 'Enter email', 'Click Submit'],
          expectedResult: 'Success message is shown and email is sent',
          status: 'pending',
          severity: 'medium'
        }
      ],
      bugs: [],
      uatScenarios: [
        {
          id: 'u1',
          title: 'End-to-End Checkout',
          businessScenario: 'A customer should be able to add an item to the cart, proceed to checkout, and complete the purchase using a credit card.',
          clientSignOff: false,
          qaSignOff: true,
          status: 'pending'
        }
      ],

      addTest: (test) => set((state) => ({
        tests: [...state.tests, { ...test, id: uuidv4(), status: 'pending' }]
      })),

      updateTestStatus: (id, status, linkedBugId) => set((state) => ({
        tests: state.tests.map(t => {
          if (t.id === id) {
            const newRecord: ExecutionRecord = {
              id: uuidv4(),
              executedAt: new Date().toISOString(),
              status,
              linkedBugId
            };
            return { ...t, status, linkedBugId, history: [...(t.history || []), newRecord] };
          }
          return t;
        })
      })),

      addBug: (bug) => set((state) => ({
        bugs: [...state.bugs, { 
          ...bug, 
          id: bug.id || uuidv4(), 
          createdAt: bug.createdAt || new Date().toISOString() 
        }]
      })),

      updateBugStatus: (id, status) => set((state) => ({
        bugs: state.bugs.map(b => b.id === id ? { ...b, status } : b)
      })),

      updateBugRootCause: (id, rootCause) => set((state) => ({
        bugs: state.bugs.map(b => b.id === id ? { ...b, rootCauseAnalysis: rootCause } : b)
      })),

      addUatScenario: (scenario) => set((state) => ({
        uatScenarios: [...state.uatScenarios, { ...scenario, id: uuidv4(), clientSignOff: false, qaSignOff: false, status: 'pending' }]
      })),

      toggleUatSignOff: (id, type) => set((state) => {
        return {
          uatScenarios: state.uatScenarios.map(s => {
            if (s.id !== id) return s;
            const signOffKey = type === 'client' ? 'clientSignOff' : 'qaSignOff';
            const updated = { ...s, [signOffKey]: !s[signOffKey] };
            if (updated.clientSignOff && updated.qaSignOff) {
              updated.status = 'approved';
            } else if (updated.status !== 'rejected') {
              updated.status = 'pending';
            }
            return updated;
          })
        };
      }),

      rejectUatScenario: (id, bugId) => set((state) => ({
        uatScenarios: state.uatScenarios.map(s => {
          if (s.id === id) {
            const updatedLinkedBugs = bugId && !s.linkedBugIds?.includes(bugId)
              ? [...(s.linkedBugIds || []), bugId]
              : s.linkedBugIds || [];
            return { ...s, status: 'rejected', linkedBugIds: updatedLinkedBugs, clientSignOff: false, qaSignOff: false };
          }
          return s;
        })
      })),

      linkBugToUat: (uatId, bugId) => set((state) => ({
        uatScenarios: state.uatScenarios.map(s => 
          s.id === uatId && !s.linkedBugIds?.includes(bugId) 
            ? { ...s, linkedBugIds: [...(s.linkedBugIds || []), bugId] } 
            : s
        )
      })),

      simulateTestExecution: () => {
        const { tests, addBug, updateTestStatus } = get();
        
        tests.forEach(test => {
          if (test.status !== 'pending') return;
          
          const isPass = Math.random() > 0.4; // 60% pass rate
          
          if (isPass) {
            updateTestStatus(test.id, 'passed');
          } else {
            const bugId = uuidv4();
            updateTestStatus(test.id, 'failed', bugId);
            
            addBug({
              id: bugId,
              title: `Test Failure: ${test.title}`,
              description: `The test "${test.title}" failed during automated execution.\nExpected: ${test.expectedResult}`,
              stepsToReproduce: test.steps,
              rootCauseAnalysis: 'Pending investigation. Automated failure detected.',
              severity: test.severity || 'medium',
              status: 'open',
              linkedTestId: test.id,
              createdAt: new Date().toISOString()
            });
          }
        });
      }
    }),
    {
      name: 'testmind-storage',
      storage: createJSONStorage(() => idbStorage),
    }
  )
);
