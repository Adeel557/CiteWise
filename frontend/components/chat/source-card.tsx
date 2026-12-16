'use client';

import { useState } from 'react';
import { ChevronDown, ExternalLink } from 'lucide-react';
import type { Citation } from '@/lib/types';
import { Badge, FileTypeIcon } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';

export function SourceCard({
  citation,
  index,
  onOpen,
  active = false,
}: {
  citation: Citation;
  index: number;
  onOpen: (docId: string, citation: Citation) => void;
  active?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const score = Math.round(citation.relevance_score * 100);

  return (
    <article
      className={cn(
        'group rounded-2xl border bg-surface p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-[var(--cw-shadow-md)]',
        active ? 'border-accent/50 ring-1 ring-accent/20' : 'border-border',
      )}
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-lg bg-accent-soft font-mono text-[11px] font-bold text-accent">
          {index + 1}
        </span>
        <FileTypeIcon fileName={citation.file_name} size="sm" />
        <div className="min-w-0 flex-1">
          <p
            className="truncate text-[12.5px] font-semibold text-text"
            title={citation.file_name}
          >
            {citation.file_name}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-faint">
            <span className="font-mono">p.{citation.page_number}</span>
            <span aria-hidden>·</span>
            <span>{score}% match</span>
            {citation.is_table && <Badge variant="warning">Table</Badge>}
          </div>
        </div>
      </div>

      <div className="mt-3 h-1 overflow-hidden rounded-full bg-surface-2">
        <div
          className="h-full rounded-full bg-gradient-to-r from-accent to-teal transition-[width] duration-700 ease-[var(--cw-ease)]"
          style={{ width: `${Math.max(4, Math.min(100, score))}%` }}
        />
      </div>

      <button
        type="button"
        onClick={() => setExpanded(prev => !prev)}
        aria-expanded={expanded}
        className="mt-2.5 flex w-full items-center gap-1.5 rounded-lg py-1 text-left text-[11.5px] font-medium text-muted transition-colors hover:text-text"
      >
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 transition-transform duration-200',
            expanded && 'rotate-180',
          )}
        />
        {expanded ? 'Hide excerpt' : 'Show excerpt'}
      </button>

      {expanded && (
        <blockquote className="animate-fade-up mt-1.5 max-h-44 overflow-y-auto whitespace-pre-wrap rounded-xl border-l-2 border-accent bg-accent-soft/60 px-3 py-2 text-[12px] leading-relaxed text-muted">
          {citation.chunk_text}
        </blockquote>
      )}

      <button
        type="button"
        onClick={() => onOpen(citation.doc_id, citation)}
        className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-accent-soft px-2.5 py-1.5 text-[11.5px] font-semibold text-accent transition-all duration-200 hover:bg-accent hover:text-white active:scale-[0.98] dark:hover:text-[#0b0d12]"
      >
        <ExternalLink className="h-3.5 w-3.5" />
        Open in viewer
      </button>
    </article>
  );
}
