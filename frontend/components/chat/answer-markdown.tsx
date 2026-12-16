'use client';

import { useMemo } from 'react';
import { renderMarkdown } from '@/lib/markdown';
import { cn } from '@/lib/utils';

/**
 * Renders assistant answers as sanitized markdown, with a blinking caret
 * appended while tokens are still streaming in.
 */
export function AnswerMarkdown({
  content,
  streaming = false,
  className,
}: {
  content: string;
  streaming?: boolean;
  className?: string;
}) {
  const html = useMemo(() => {
    const rendered = renderMarkdown(content);
    return streaming
      ? `${rendered}<span class="streaming-caret" aria-hidden="true"></span>`
      : rendered;
  }, [content, streaming]);

  return (
    <div
      className={cn('md-body md-compact', className)}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
