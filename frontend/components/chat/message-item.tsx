'use client';

import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import type { ChatMessage, Citation, StreamPhase } from '@/lib/types';
import { AnswerMarkdown } from '@/components/chat/answer-markdown';
import { SourceStrip } from '@/components/chat/source-strip';
import { Button, Skeleton } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';

function TypingDots() {
  return (
    <span className="inline-flex items-center gap-1" aria-hidden="true">
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent [animation-delay:150ms]" />
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent [animation-delay:300ms]" />
    </span>
  );
}

export function MessageItem({
  message,
  streaming,
  phase,
  onOpenSource,
  onRetry,
}: {
  message: ChatMessage;
  streaming: boolean;
  phase: StreamPhase;
  onOpenSource: (docId: string, citation: Citation) => void;
  onRetry: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  if (message.role === 'user') {
    return (
      <div className="animate-fade-up flex justify-end">
        <div className="max-w-[88%] rounded-2xl rounded-br-md bg-accent px-4 py-2.5 text-[13.5px] leading-relaxed text-white shadow-[var(--cw-shadow-sm)] sm:max-w-[78%] dark:text-[#0b0d12]">
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
      </div>
    );
  }

  const isSearching =
    streaming && phase === 'searching' && message.citations.length === 0;
  const isGenerating =
    streaming && !isSearching && !message.content && !message.error;
  const showAnswer = Boolean(message.content);
  const showError = Boolean(message.error) && !message.content;

  async function copyAnswer() {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable */
    }
  }

  return (
    <div className="animate-fade-up flex items-start gap-3">
      <div className="mt-0.5 flex h-8 w-8 flex-none items-center justify-center rounded-xl bg-gradient-to-br from-[#5b5bd6] via-[#6366f1] to-[#14b8a6] text-white shadow-[0_4px_12px_rgba(91,91,214,0.3)]">
        <Sparkles className="h-4 w-4" strokeWidth={2.2} />
      </div>

      <div className="min-w-0 flex-1 space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-[12.5px] font-semibold tracking-tight text-text">
            CiteWise
          </span>
          {streaming ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2 py-0.5 text-[10.5px] font-medium text-accent">
              <TypingDots />
              {isSearching ? 'Searching' : 'Writing'}
            </span>
          ) : message.stopped ? (
            <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10.5px] font-medium text-faint">
              Stopped
            </span>
          ) : !message.error &&
            message.citations.length > 0 &&
            message.content ? (
            <span className="rounded-full bg-success-soft px-2 py-0.5 text-[10.5px] font-medium text-success">
              Grounded
            </span>
          ) : null}
        </div>

        {message.citations.length > 0 && (
          <SourceStrip citations={message.citations} onOpen={onOpenSource} />
        )}

        {isSearching && (
          <div className="rounded-2xl border border-border bg-surface p-4 shadow-[var(--cw-shadow-sm)]">
            <div className="flex items-center gap-2.5 text-[12.5px] font-medium text-muted">
              <TypingDots />
              Searching your documents…
            </div>
            <div className="mt-3 flex gap-2 overflow-hidden">
              {[0, 1, 2].map(i => (
                <div
                  key={i}
                  className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-border bg-surface-2/40 px-3 py-2.5"
                >
                  <Skeleton className="h-8 w-8 flex-none rounded-xl" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <Skeleton className="h-2.5 w-4/5" />
                    <Skeleton className="h-2 w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {isGenerating && (
          <div className="rounded-2xl border border-border bg-surface p-4 shadow-[var(--cw-shadow-sm)]">
            <div className="flex items-center gap-2.5 text-[12.5px] font-medium text-muted">
              <TypingDots />
              Generating answer…
            </div>
            <div className="mt-3.5 space-y-2.5">
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-11/12" />
              <Skeleton className="h-3 w-4/5" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          </div>
        )}

        {showAnswer && (
          <div className="rounded-2xl border border-border bg-surface px-4 py-3.5 shadow-[var(--cw-shadow-sm)] sm:px-5 sm:py-4">
            <AnswerMarkdown content={message.content} streaming={streaming} />
            {!streaming && (
              <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5">
                <span className="text-[10.5px] text-faint">
                  {message.citations.length > 0
                    ? `Based on ${message.citations.length} cited passage${
                        message.citations.length === 1 ? '' : 's'
                      }`
                    : 'No matching passages found'}
                </span>
                <button
                  type="button"
                  onClick={() => void copyAnswer()}
                  aria-label="Copy answer"
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors',
                    copied
                      ? 'text-success'
                      : 'text-faint hover:bg-surface-2 hover:text-text',
                  )}
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        )}

        {!showAnswer && !streaming && message.stopped && !message.error && (
          <p className="text-[12px] italic text-faint">
            Generation stopped before an answer was produced.
          </p>
        )}

        {(showError || (message.error && showAnswer)) && (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-3 rounded-2xl border border-danger/30 bg-danger-soft px-4 py-3 text-[12.5px] text-danger"
          >
            <AlertTriangle className="h-4 w-4 flex-none" />
            <span className="min-w-0 flex-1 break-words">
              {message.error ?? 'Something went wrong while answering.'}
            </span>
            {!streaming && (
              <Button
                variant="secondary"
                size="sm"
                icon={<RefreshCw className="h-3.5 w-3.5" />}
                onClick={onRetry}
              >
                Retry
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
