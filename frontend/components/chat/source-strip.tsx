'use client';

import type { Citation } from '@/lib/types';
import { FileTypeIcon } from '@/components/ui/primitives';

/**
 * Compact, horizontally scrollable citation chips shown directly beneath an
 * assistant answer. Clicking a chip opens the exact passage in the viewer.
 */
export function SourceStrip({
  citations,
  onOpen,
}: {
  citations: Citation[];
  onOpen: (docId: string, citation: Citation) => void;
}) {
  if (!citations.length) return null;

  return (
    <div>
      <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-faint">
        Sources · {citations.length}
      </p>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1.5">
        {citations.map((ref, index) => {
          const score = Math.round(ref.relevance_score * 100);
          return (
            <button
              key={`${ref.doc_id}-${ref.chunk_index}-${index}`}
              type="button"
              onClick={() => onOpen(ref.doc_id, ref)}
              style={{ animationDelay: `${index * 45}ms` }}
              title={`${ref.file_name} — page ${ref.page_number} · ${score}% match`}
              className="group animate-fade-up flex flex-none items-center gap-2.5 rounded-xl border border-border bg-surface px-3 py-2 text-left shadow-[var(--cw-shadow-sm)] transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/50 hover:shadow-[var(--cw-shadow-md)] active:scale-[0.98]"
            >
              <span className="flex h-6 w-6 flex-none items-center justify-center rounded-lg bg-accent-soft font-mono text-[11px] font-bold text-accent">
                {index + 1}
              </span>
              <FileTypeIcon fileName={ref.file_name} size="sm" />
              <span className="min-w-0">
                <span className="block max-w-[150px] truncate text-[11.5px] font-semibold text-text transition-colors group-hover:text-accent">
                  {ref.file_name}
                </span>
                <span className="block text-[10.5px] text-faint">
                  p.{ref.page_number} · {score}% match
                  {ref.is_table ? ' · table' : ''}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
