import type { Metadata } from 'next';
import './globals.css';
import { WorkspaceProvider } from '@/components/WorkspaceProvider';

export const metadata: Metadata = {
  title: 'CartGeist OS — Autonomous Commerce & Scoped MCP Control Plane',
  description:
    'Daylight editorial AI Agent Engineer control plane orchestrating 15 domain specialists, 46 scoped MCP tools, n8n pipelines, Prompt Shield, and $100 HITL approvals. Built by Akash Jadon.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F8F7F4] text-[#141413] antialiased">
        <WorkspaceProvider>{children}</WorkspaceProvider>
      </body>
    </html>
  );
}
