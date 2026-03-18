import type {Metadata} from 'next';
import './globals.css'; // Global styles
import { Sidebar } from '@/components/Sidebar';
import Chatbot from '@/components/Chatbot';

export const metadata: Metadata = {
  title: 'TestMind AI - Autonomous AI Testing Platform',
  description: 'Manage UAT, Bug Tracking, Test Generation, and Release Readiness.',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en" className="h-full bg-slate-50">
      <body className="h-full flex overflow-hidden" suppressHydrationWarning>
        <Sidebar />
        <main className="flex-1 overflow-y-auto bg-slate-50">
          {children}
        </main>
        <Chatbot />
      </body>
    </html>
  );
}
