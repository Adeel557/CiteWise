'use client';

import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  BookOpen,
  Clock,
  FileText,
  Layers,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useWorkspace } from '@/components/providers/workspace-provider';
import type { Citation } from '@/lib/types';
import { MessageItem } from '@/components/chat/message-item';
import { ChatComposer } from '@/components/chat/chat-composer';
import { SidePanel } from '@/components/viewer/side-panel';
import { Button, Skeleton } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';

const SUGGESTIONS = [
  {
    icon: FileText,
    title: 'Summarize the key points',
    prompt: 'Summarize the key points across my documents.',
  },
  {
    icon: Clock,
    title: 'Extract important facts',
    prompt:
      'What are the most important dates, figures, and names in my documents?',
  },
  {
    icon: AlertTriangle,
    title: 'Find risks and open questions',
    prompt:
      'What risks, warnings, or open questions are mentioned in my documents?',
  },
  {
    icon: Layers,
    title: 'Compare documents',
    prompt: 'Compare the main topics covered across my documents.',
  },
];

export function ChatView() {
  const searchParams = useSearchParams();

  const {
    docs,
    docsLoading,
    messages,
    streaming,
    phase,
    ask,
    stopStreaming,
    clearChat,
    retryLast,
    openUpload,
    openSource,
    activeDocId,
    mobilePanelOpen,
    setMobilePanelOpen,
  } = useWorkspace();

  const [panelOpen, setPanelOpen] = useState(true);
  const [lastActiveDocId, setLastActiveDocId] = useState<string | null>(
    activeDocId,
  );
  const scrollRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const shouldAutoScroll = useRef(true);
  const handledQueryRef = useRef<string | null>(null);

  const composerDisabled = !docsLoading && docs.length === 0;

  // Deep link: /chat?q=... asks the question immediately, then cleans the URL.
  const qParam = searchParams.get('q');
  useEffect(() => {
    const q = qParam?.trim();
    if (!q || handledQueryRef.current === q) return;
    handledQueryRef.current = q;
    shouldAutoScroll.current = true;
    void ask(q);
    // Remove the one-shot question param so a refresh doesn't re-ask it.
    window.history.replaceState(null, '', '/chat');
  }, [qParam, ask]);

  // Reopen the sources panel whenever a document is opened while it's hidden.
  if (activeDocId !== lastActiveDocId) {
    setLastActiveDocId(activeDocId);
    if (activeDocId) setPanelOpen(true);
  }

  // Close the mobile viewer overlay with Escape.
  useEffect(() => {
    if (!mobilePanelOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobilePanelOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobilePanelOpen, setMobilePanelOpen]);

  useEffect(() => {
    if (!shouldAutoScroll.current) return;
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, streaming, phase]);

  function handleScroll() {
    const el = scrollRef.current;
    if (!el) return;
    shouldAutoScroll.current =
      el.scrollHeight - el.scrollTop - el.clientHeight < 140;
  }

  function handleAsk(question: string, topK: number) {
    shouldAutoScroll.current = true;
    void ask(question, topK);
  }

  function handleOpenSource(docId: string, citation: Citation) {
    setPanelOpen(true);
    openSource(docId, citation);
  }

  function handleSuggest(prompt: string) {
    handleAsk(prompt, 5);
  }

  const scopeLabel = docsLoading
    ? 'Loading library…'
    : docs.length === 0
      ? 'No documents indexed'
      : `All documents · ${docs.length} file${docs.length === 1 ? '' : 's'}`;

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden">
      {/* Conversation column */}
      <section className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-12 flex-none items-center gap-2 border-b border-border bg-surface/60 px-3 backdrop-blur-sm sm:px-6">
          <span className="inline-flex min-w-0 items-center gap-2 rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-muted">
            <span
              className={cn(
                'h-1.5 w-1.5 flex-none rounded-full',
                docs.length > 0 ? 'bg-success' : 'bg-faint',
              )}
            />
            <span className="truncate">{scopeLabel}</span>
          </span>

          <div className="flex-1" />

          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                shouldAutoScroll.current = true;
                clearChat();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11.5px] font-medium text-faint transition-colors hover:bg-surface-2 hover:text-text"
            >
              <Trash2 className="h-3.5 w-3.5" />
              New chat
            </button>
          )}

          <button
            type="button"
            onClick={() => setPanelOpen(open => !open)}
            aria-pressed={panelOpen}
            className="hidden items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11.5px] font-medium text-faint transition-colors hover:bg-surface-2 hover:text-text xl:inline-flex"
          >
            <BookOpen className="h-3.5 w-3.5" />
            {panelOpen ? 'Hide sources' : 'Show sources'}
          </button>
        </div>

        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="min-h-0 flex-1 overflow-y-auto"
        >
          {messages.length === 0 ? (
            <div className="flex min-h-full items-center justify-center px-4 py-8 sm:px-6">
              <div className="animate-fade-up w-full max-w-2xl text-center">
                <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#5b5bd6] via-[#6366f1] to-[#14b8a6] text-white shadow-[0_12px_32px_rgba(91,91,214,0.35)]">
                  <Sparkles className="h-6 w-6" strokeWidth={2} />
                </div>
                <h2 className="text-2xl font-semibold tracking-tight text-text sm:text-[28px]">
                  Ask your documents anything
                </h2>
                <p className="mx-auto mt-2 max-w-md text-[13.5px] leading-relaxed text-muted">
                  {docs.length > 0
                    ? `CiteWise searches across your ${docs.length} indexed document${
                        docs.length === 1 ? '' : 's'
                      } and answers with exact, verifiable citations.`
                    : 'Upload your documents and get grounded answers with exact citations for every claim.'}
                </p>

                {docsLoading ? (
                  <div className="mt-7 grid gap-2.5 text-left sm:grid-cols-2">
                    {[0, 1, 2, 3].map(i => (
                      <div
                        key={i}
                        className="rounded-2xl border border-border bg-surface p-4"
                      >
                        <Skeleton className="mb-3 h-8 w-8 rounded-xl" />
                        <Skeleton className="mb-2 h-3 w-2/3" />
                        <Skeleton className="h-2.5 w-full" />
                      </div>
                    ))}
                  </div>
                ) : docs.length === 0 ? (
                  <div className="mx-auto mt-7 max-w-md rounded-2xl border border-dashed border-border bg-surface p-6 shadow-[var(--cw-shadow-sm)]">
                    <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
                      <Upload className="h-5 w-5" />
                    </div>
                    <p className="text-[14px] font-semibold text-text">
                      Your library is empty
                    </p>
                    <p className="mx-auto mt-1 max-w-xs text-[12.5px] leading-relaxed text-muted">
                      Upload a PDF, DOCX, MD, CSV, or TXT file to start asking
                      questions with citations.
                    </p>
                    <Button
                      size="md"
                      className="mt-4"
                      icon={<Upload className="h-4 w-4" />}
                      onClick={() => openUpload()}
                    >
                      Upload documents
                    </Button>
                  </div>
                ) : (
                  <div className="mt-7 grid gap-2.5 text-left sm:grid-cols-2">
                    {SUGGESTIONS.map((item, index) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.title}
                          type="button"
                          onClick={() => handleSuggest(item.prompt)}
                          style={{ animationDelay: `${index * 50}ms` }}
                          className="group animate-fade-up flex items-start gap-3 rounded-2xl border border-border bg-surface p-4 text-left shadow-[var(--cw-shadow-sm)] transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/50 hover:shadow-[var(--cw-shadow-md)] active:scale-[0.99]"
                        >
                          <span className="flex h-8 w-8 flex-none items-center justify-center rounded-xl bg-accent-soft text-accent transition-transform duration-200 group-hover:scale-105">
                            <Icon className="h-4 w-4" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-[12.5px] font-semibold text-text transition-colors group-hover:text-accent">
                              {item.title}
                            </span>
                            <span className="mt-0.5 block text-[11.5px] leading-relaxed text-faint">
                              {item.prompt}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="mx-auto w-full max-w-3xl space-y-7 px-4 py-6 sm:px-6">
              {messages.map((message, index) => {
                const isLast = index === messages.length - 1;
                return (
                  <MessageItem
                    key={message.id}
                    message={message}
                    streaming={streaming && isLast && message.role === 'assistant'}
                    phase={phase}
                    onOpenSource={handleOpenSource}
                    onRetry={retryLast}
                  />
                );
              })}
              <div ref={endRef} className="h-px" />
            </div>
          )}
        </div>

        <ChatComposer
          onAsk={handleAsk}
          streaming={streaming}
          onStop={stopStreaming}
          disabled={composerDisabled}
          docsCount={docs.length}
        />
      </section>

      {/* Desktop sources & document panel */}
      {panelOpen && (
        <aside className="hidden w-[400px] flex-none border-l border-border bg-surface xl:flex xl:flex-col 2xl:w-[440px]">
          <SidePanel />
        </aside>
      )}

      {/* Mobile / tablet viewer overlay */}
      {mobilePanelOpen && (
        <div className="fixed inset-0 z-[85] xl:hidden">
          <button
            type="button"
            aria-label="Close panel"
            onClick={() => setMobilePanelOpen(false)}
            className="animate-fade-in absolute inset-0 bg-[var(--cw-overlay)] backdrop-blur-[2px]"
          />
          <div className="animate-slide-in-right absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-border bg-surface shadow-[var(--cw-shadow-lg)]">
            <SidePanel mobile onCloseMobile={() => setMobilePanelOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
