import type { Metadata } from 'next';
import './globals.css';
import { WorkspaceProvider } from '@/components/WorkspaceProvider';

export const metadata: Metadata = {
  title: 'CartGeist OS — Real-Time E-Commerce Automation & Specialist Agents',
  description:
    'Autonomous AI Agent Engineer control plane orchestrating specialist e-commerce agents, MCP tools, n8n workflows, Prompt Shield, and HITL approvals. Built by Akash Jadon.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen bg-bg-dark-lm dark:bg-bg-dark text-text-lm dark:text-text font-generalSans antialiased">
        <WorkspaceProvider>{children}</WorkspaceProvider>
      </body>
    </html>
  );
}
