'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Citation } from '@/lib/types';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Download,
  FileText,
  RefreshCw,
  X,
} from 'lucide-react';
import { useWorkspace } from '@/components/providers/workspace-provider';
import { SourceCard } from '@/components/chat/source-card';
import { Button, EmptyState, Skeleton } from '@/components/ui/primitives';
import { originalFileUrl } from '@/lib/api';
import { highlightChunk } from '@/lib/highlight';
import { renderMarkdown } from '@/lib/markdown';
import { cn } from '@/lib/utils';

function parseMarkdown(content: string): string {
  const withMarkers = content.replace(
    /<!--\s*page:(\d+)\s*-->/g,
    '\n\n---\n\n*— Page $1 —*\n\n',
  );
  return renderMarkdown(withMarkers);
}

function countPages(content: string): number {
  const matches = Array.from(content.matchAll(/<!--\s*page:(\d+)\s*-->/g));
  if (!matches.length) return 1;
  return Math.max(...matches.map(m => Number(m[1])), 1);
}

function DocumentViewer({ onBack }: { onBack: () => void }) {
  const {
    tabs,
    activeDocId,
    pendingHighlight,
    closeTab,
    openDocument,
  } = useWorkspace();
  const [mode, setMode] = useState<'markdown' | 'original'>('markdown');
  const contentRef = useRef<HTMLDivElement>(null);

  const activeTab = tabs.find(tab => tab.docId === activeDocId) ?? null;
  const content = activeTab?.content ?? '';
  const html = useMemo(
    () => (content ? parseMarkdown(content) : ''),
    [content],
  );
  const pages = useMemo(() => (content ? countPages(content) : 0), [content]);

  useEffect(() => {
    if (!pendingHighlight || !activeTab) return;
    if (activeTab.loading || activeTab.error) return;
    if (activeTab.docId !== pendingHighlight.doc_id) return;
    if (mode !== 'markdown') return;
    const el = contentRef.current;
    if (!el) return;

    const frame = requestAnimationFrame(() => {
      el.querySelectorAll('[data-hl-banner]').forEach(node => node.remove());
      const found = highlightChunk(
        el,
        pendingHighlight.chunk_text,
        pendingHighlight.is_table,
      );
      if (!found) {
        const note = document.createElement('div');
        note.setAttribute('data-hl-banner', '1');
        note.className =
          'mb-4 rounded-xl border border-border bg-surface-2 px-3.5 py-2.5 text-[12px] leading-relaxed text-muted';
        const page = pendingHighlight.page_number;
        const excerpt = pendingHighlight.chunk_text.slice(0, 160);
        note.textContent = `Cited passage (p.${page}): “${excerpt}${pendingHighlight.chunk_text.length > 160 ? '…' : ''}”`;
        el.prepend(note);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [activeTab, pendingHighlight, mode]);

  if (!activeTab) {
    return (
      <EmptyState
        icon={<FileText className="h-6 w-6" />}
        title="No document open"
        description="Select a citation from the Sources tab to open the exact passage in the viewer."
      />
    );
  }

  const originalUrl = originalFileUrl(activeTab.docId);

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Tab bar */}
      <div className="flex flex-none items-center gap-1 overflow-x-auto border-b border-border bg-surface-2/40 px-2 py-1.5">
        {tabs.map(tab => (
          <div
            key={tab.docId}
            className={cn(
              'group flex max-w-[170px] flex-none items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11.5px] font-medium transition-colors',
              tab.docId === activeDocId
                ? 'bg-surface text-text shadow-[var(--cw-shadow-sm)]'
                : 'text-muted hover:bg-surface/70 hover:text-text',
            )}
          >
            <button
              type="button"
              className="min-w-0 flex-1 truncate text-left"
              title={tab.fileName}
              onClick={() => openDocument(tab.docId, tab.fileName)}
            >
              {tab.fileName}
            </button>
            <button
              type="button"
              aria-label={`Close ${tab.fileName}`}
              title="Close document"
              onClick={() => closeTab(tab.docId)}
              className="rounded p-0.5 text-faint opacity-70 transition-colors hover:bg-danger-soft hover:text-danger group-hover:opacity-100"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-none items-center gap-2 border-b border-border px-3 py-2.5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[12px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-text"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Sources
        </button>
        <div className="mx-1 h-4 w-px bg-border" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12.5px] font-semibold text-text" title={activeTab.fileName}>
            {activeTab.fileName}
          </p>
          {!activeTab.loading && !activeTab.error && (
            <p className="text-[10.5px] text-faint">
              {pages} page{pages === 1 ? '' : 's'} · {activeTab.fileType.toUpperCase()}
            </p>
          )}
        </div>
        <div className="flex flex-none items-center rounded-lg border border-border bg-surface-2 p-0.5">
          {(['markdown', 'original'] as const).map(m => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={cn(
                'rounded-md px-2 py-1 text-[11px] font-medium capitalize transition-all duration-200',
                mode === m
                  ? 'bg-surface text-text shadow-[var(--cw-shadow-sm)]'
                  : 'text-faint hover:text-text',
              )}
            >
              {m === 'markdown' ? 'Text' : 'Original'}
            </button>
          ))}
        </div>
      </div>

      {/* Body */}
      {activeTab.loading ? (
        <div className="space-y-3 p-6">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-11/12" />
          <Skeleton className="h-3 w-4/5" />
          <Skeleton className="mt-6 h-4 w-1/2" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-3/4" />
        </div>
      ) : activeTab.error ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
          <AlertCircle className="h-6 w-6 text-danger" />
          <p className="text-[13px] font-medium text-text">Could not load document</p>
          <p className="max-w-xs text-[12px] text-muted">{activeTab.error}</p>
          <Button
            variant="secondary"
            size="sm"
            icon={<RefreshCw className="h-3.5 w-3.5" />}
            onClick={() => openDocument(activeTab.docId, activeTab.fileName)}
          >
            Try again
          </Button>
        </div>
      ) : mode === 'original' ? (
        <div className="flex min-h-0 flex-1 flex-col bg-surface-2/40">
          {activeTab.fileType === 'pdf' ? (
            <iframe
              key={activeTab.docId}
              title={activeTab.fileName}
              src={originalUrl}
              loading="lazy"
              className="h-full min-h-[420px] w-full flex-1 border-0 bg-white"
            />
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
              <BookOpen className="h-6 w-6 text-accent" />
              <p className="text-[13px] font-medium text-text">
                Inline preview is available for PDF files
              </p>
              <p className="max-w-xs text-[12px] text-muted">
                Open or download the original {activeTab.fileType.toUpperCase()} file below.
              </p>
              <a
                href={originalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2 text-[12.5px] font-medium text-white transition-all hover:bg-accent-hover active:scale-[0.98] dark:text-[#0b0d12]"
              >
                <Download className="h-3.5 w-3.5" />
                Open original file
              </a>
            </div>
          )}
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div
            ref={contentRef}
            className="md-body"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </div>
      )}
    </div>
  );
}

export function SidePanel({
  mobile = false,
  onCloseMobile,
}: {
  mobile?: boolean;
  onCloseMobile?: () => void;
}) {
  const {
    latestCitations,
    streaming,
    phase,
    activeDocId,
    pendingHighlight,
    tabs,
    openSource,
    closeTab,
  } = useWorkspace();
  // The viewer is shown whenever a document/passage is opened, unless the user
  // explicitly switched back to the Sources list for that exact trigger.
  const [dismissed, setDismissed] = useState<{
    docId: string | null;
    pending: Citation | null;
  } | null>(null);

  const activeTab = tabs.find(tab => tab.docId === activeDocId) ?? null;
  const isDismissed =
    dismissed !== null &&
    dismissed.docId === activeDocId &&
    dismissed.pending === pendingHighlight;
  const showDocument = Boolean(activeTab) && !isDismissed;

  function showSources() {
    setDismissed({ docId: activeDocId, pending: pendingHighlight });
  }

  function showDocumentView() {
    if (activeTab) setDismissed(null);
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface">
      {/* Panel header */}
      <div className="flex h-12 flex-none items-center gap-1 border-b border-border px-3">
        <div className="flex items-center gap-1 rounded-lg bg-surface-2 p-0.5">
          <button
            type="button"
            onClick={showSources}
            className={cn(
              'rounded-md px-2.5 py-1.5 text-[11.5px] font-medium transition-all',
              !showDocument
                ? 'bg-surface text-text shadow-[var(--cw-shadow-sm)]'
                : 'text-faint hover:text-text',
            )}
          >
            Sources{latestCitations.length > 0 ? ` · ${latestCitations.length}` : ''}
          </button>
          <button
            type="button"
            onClick={showDocumentView}
            disabled={!activeTab}
            className={cn(
              'rounded-md px-2.5 py-1.5 text-[11.5px] font-medium transition-all disabled:pointer-events-none disabled:opacity-40',
              showDocument
                ? 'bg-surface text-text shadow-[var(--cw-shadow-sm)]'
                : 'text-faint hover:text-text',
            )}
          >
            Document
          </button>
        </div>
        <div className="flex-1" />
        {activeTab && showDocument && (
          <button
            type="button"
            onClick={() => closeTab(activeTab.docId)}
            className="hidden rounded-lg px-2 py-1.5 text-[11px] font-medium text-faint transition-colors hover:bg-surface-2 hover:text-text xl:inline-flex"
          >
            Close tab
          </button>
        )}
        {mobile && onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close panel"
            className="rounded-lg p-1.5 text-muted transition-colors hover:bg-surface-2 hover:text-text"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Panel body */}
      <div className="min-h-0 flex-1 overflow-hidden">
        {showDocument ? (
          <DocumentViewer
            key={activeTab?.docId ?? 'viewer'}
            onBack={showSources}
          />
        ) : (
          <div className="h-full overflow-y-auto p-4">
            {streaming && phase === 'searching' ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-[12px] font-medium text-muted">
                  <span className="inline-flex gap-1">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent [animation-delay:150ms]" />
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent [animation-delay:300ms]" />
                  </span>
                  Searching your documents…
                </div>
                {[0, 1, 2].map(i => (
                  <div key={i} className="rounded-2xl border border-border p-3.5">
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-6 w-6 rounded-lg" />
                      <Skeleton className="h-8 w-8 rounded-xl" />
                      <div className="flex-1 space-y-1.5">
                        <Skeleton className="h-3 w-2/3" />
                        <Skeleton className="h-2.5 w-1/3" />
                      </div>
                    </div>
                    <Skeleton className="mt-3 h-1 w-full rounded-full" />
                  </div>
                ))}
              </div>
            ) : latestCitations.length === 0 ? (
              <EmptyState
                icon={<BookOpen className="h-6 w-6" />}
                title="No sources yet"
                description="Ask a question and CiteWise will list the exact passages used to build the answer."
                className="h-full"
              />
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between px-0.5">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-faint">
                    Retrieved passages
                  </p>
                  <span className="text-[10.5px] text-faint">ranked by relevance</span>
                </div>
                <div className="animate-stagger space-y-3">
                  {latestCitations.map((citation, index) => (
                    <SourceCard
                      key={`${citation.doc_id}-${citation.chunk_index}-${index}`}
                      citation={citation}
                      index={index}
                      onOpen={openSource}
                      active={activeDocId === citation.doc_id && showDocument}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}


