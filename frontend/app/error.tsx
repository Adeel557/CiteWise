'use client';

import { useEffect } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/primitives';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex h-dvh items-center justify-center bg-bg p-6">
      <div className="animate-scale-in w-full max-w-md rounded-2xl border border-border bg-surface p-7 text-center shadow-[var(--cw-shadow-lg)]">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-soft text-danger">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <h1 className="text-[18px] font-semibold tracking-tight text-text">
          Something went wrong
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">
          CiteWise ran into an unexpected error while rendering this page.
        </p>
        <Button
          className="mt-5"
          icon={<RefreshCw className="h-4 w-4" />}
          onClick={reset}
        >
          Try again
        </Button>
      </div>
    </div>
  );
}
