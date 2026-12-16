import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ChatView } from '@/components/chat/chat-view';
import { Skeleton } from '@/components/ui/primitives';

export const metadata: Metadata = {
  title: 'Ask AI',
};

function ChatSkeleton() {
  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-md space-y-4 text-center">
        <Skeleton className="mx-auto h-14 w-14 rounded-2xl" />
        <Skeleton className="mx-auto h-6 w-64" />
        <Skeleton className="mx-auto h-3 w-full" />
        <Skeleton className="mx-auto h-3 w-4/5" />
      </div>
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={<ChatSkeleton />}>
      <ChatView />
    </Suspense>
  );
}
