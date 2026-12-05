import React from 'react';
import { ChatWorkspaceView } from '@/components/ChatWorkspaceView';

export default async function ChatThreadPage({
  params,
}: {
  params: Promise<{ chatId: string }>;
}) {
  const { chatId } = await params;
  return <ChatWorkspaceView activeChatId={chatId} />;
}
