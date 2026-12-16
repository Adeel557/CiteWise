'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Minus, Plus, Square } from 'lucide-react';
import { Kbd } from '@/components/ui/primitives';
import { clamp, cn } from '@/lib/utils';

interface ChatComposerProps {
  onAsk: (question: string, topK: number) => void;
  streaming: boolean;
  onStop: () => void;
  disabled?: boolean;
  docsCount: number;
}

export function ChatComposer({
  onAsk,
  streaming,
  onStop,
  disabled = false,
  docsCount,
}: ChatComposerProps) {
  const [question, setQuestion] = useState('');
  const [topK, setTopK] = useState(5);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`;
  }, [question]);

  function submit() {
    const trimmed = question.trim();
    if (!trimmed || streaming || disabled) return;
    onAsk(trimmed, topK);
    setQuestion('');
  }

  const placeholder = disabled
    ? 'Upload a document to start asking questions…'
    : 'Ask anything about your documents…';

  return (
    <div className="flex-none px-3 pb-3 pt-1 sm:px-6 sm:pb-4">
      <div className="mx-auto w-full max-w-3xl">
        <form
          onSubmit={event => {
            event.preventDefault();
            submit();
          }}
          className={cn(
            'rounded-2xl border border-border bg-surface shadow-[var(--cw-shadow-md)] transition-all duration-200 focus-within:border-accent/60 focus-within:ring-4 focus-within:ring-accent/10',
            disabled && 'opacity-70',
          )}
        >
          <label htmlFor="citewise-question" className="sr-only">
            Ask a question about your documents
          </label>
          <textarea
            id="citewise-question"
            ref={textareaRef}
            value={question}
            onChange={event => setQuestion(event.target.value)}
            onKeyDown={event => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                submit();
              }
            }}
            rows={1}
            disabled={disabled}
            placeholder={placeholder}
            className="block max-h-[168px] w-full resize-none bg-transparent px-4 pb-1.5 pt-3.5 text-[13.5px] leading-relaxed text-text placeholder:text-faint focus:outline-none disabled:cursor-not-allowed"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-2.5">
            <div
              className="flex items-center gap-0.5 rounded-xl border border-border bg-surface-2/60 p-1"
              title="Search depth — number of document passages retrieved for each question (1–20)"
            >
              <button
                type="button"
                aria-label="Decrease search depth"
                title="Decrease search depth"
                disabled={topK <= 1}
                onClick={() => setTopK(value => clamp(value - 1, 1, 20))}
                className="flex h-6 w-6 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-text disabled:pointer-events-none disabled:opacity-35"
              >
                <Minus className="h-3 w-3" />
              </button>
              <span className="min-w-[4.7rem] px-1 text-center text-[11px] font-medium text-muted">
                <span className="font-mono font-semibold text-text">{topK}</span>{' '}
                source{topK === 1 ? '' : 's'}
              </span>
              <button
                type="button"
                aria-label="Increase search depth"
                title="Increase search depth"
                disabled={topK >= 20}
                onClick={() => setTopK(value => clamp(value + 1, 1, 20))}
                className="flex h-6 w-6 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-text disabled:pointer-events-none disabled:opacity-35"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden items-center gap-1.5 text-[11px] text-faint md:inline-flex">
                <Kbd>Enter</Kbd> to send
                <span aria-hidden>·</span>
                <Kbd>Shift</Kbd>+<Kbd>Enter</Kbd> new line
              </span>
              {streaming ? (
                <button
                  type="button"
                  onClick={onStop}
                  aria-label="Stop generating"
                  title="Stop generating"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface text-text transition-all duration-200 hover:border-danger/40 hover:bg-danger-soft hover:text-danger active:scale-95"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!question.trim() || disabled}
                  aria-label="Send question"
                  title="Send question"
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-white shadow-sm transition-all duration-200 hover:bg-accent-hover active:scale-95 disabled:pointer-events-none disabled:opacity-35 dark:text-[#0b0d12]"
                >
                  <ArrowUp className="h-4 w-4" strokeWidth={2.5} />
                </button>
              )}
            </div>
          </div>
        </form>

        <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-[11px] text-faint">
          {disabled
            ? 'No documents indexed yet — upload files to get started.'
            : `CiteWise searches across all indexed documents (${docsCount} file${
                docsCount === 1 ? '' : 's'
              }). Verify important details in the cited sources.`}
        </p>
      </div>
    </div>
  );
}
