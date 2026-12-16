import Link from 'next/link';
import { ArrowLeft, FileQuestion } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex h-dvh items-center justify-center bg-bg p-6">
      <div className="animate-scale-in w-full max-w-md rounded-2xl border border-border bg-surface p-7 text-center shadow-[var(--cw-shadow-lg)]">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <FileQuestion className="h-5 w-5" />
        </div>
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-faint">
          404
        </p>
        <h1 className="mt-2 text-[20px] font-semibold tracking-tight text-text">
          Page not found
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">
          The page you’re looking for doesn’t exist in your CiteWise workspace.
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-accent px-4 text-[13px] font-medium text-white shadow-sm transition-all hover:bg-accent-hover active:scale-[0.98] dark:text-[#0b0d12]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
