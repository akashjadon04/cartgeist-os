import type { Metadata } from 'next';
import './globals.css';
import { WorkspaceProvider } from '@/components/WorkspaceProvider';

export const metadata: Metadata = {
  title: 'CartGeist OS — Autonomous Commerce & Scoped MCP Agent Platform',
  description:
    'Autonomous AI Agent Engineer control plane orchestrating 15 specialists, scoped MCP tools, n8n pipelines, Prompt Shield, and $100 HITL approvals. Built by Akash Jadon.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[var(--cg-bg)] text-[var(--cg-ink)] antialiased">
        <WorkspaceProvider>{children}</WorkspaceProvider>
      </body>
    </html>
  );
}
