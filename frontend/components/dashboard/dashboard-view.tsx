'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  Database,
  FileText,
  Layers,
  MessageSquareText,
  Search,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useWorkspace } from '@/components/providers/workspace-provider';
import { useHealth } from '@/lib/hooks/use-health';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  FileTypeIcon,
  IconButton,
  Skeleton,
} from '@/components/ui/primitives';
import {
  cn,
  formatNumber,
  formatRelativeTime,
  getExt,
} from '@/lib/utils';
import type { DocRecord } from '@/lib/types';

const QUICK_PROMPTS = [
  'Summarize the key points across my documents.',
  'What are the most important dates, figures, and names?',
  'What risks, warnings, or open questions are mentioned?',
  'Compare the main topics covered in my documents.',
];

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function StatCard({
  label,
  value,
  hint,
  icon,
  tone,
  loading,
}: {
  label: string;
  value: string;
  hint: string;
  icon: React.ReactNode;
  tone: 'accent' | 'teal' | 'amber' | 'green';
  loading?: boolean;
}) {
  const toneClass = {
    accent: 'bg-accent-soft text-accent',
    teal: 'bg-teal/10 text-teal',
    amber: 'bg-warning-soft text-warning',
    green: 'bg-success-soft text-success',
  }[tone];

  return (
    <Card className="p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-[var(--cw-shadow-md)] sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11.5px] font-medium uppercase tracking-[0.08em] text-faint">
            {label}
          </p>
          {loading ? (
            <Skeleton className="mt-2 h-7 w-16" />
          ) : (
            <p className="mt-1.5 font-mono text-[24px] font-semibold leading-none tracking-tight text-text">
              {value}
            </p>
          )}
          <p className="mt-2 truncate text-[11.5px] text-faint">{hint}</p>
        </div>
        <span
          className={cn(
            'flex h-9 w-9 flex-none items-center justify-center rounded-xl',
            toneClass,
          )}
        >
          {icon}
        </span>
      </div>
    </Card>
  );
}

export function DashboardView() {
  const router = useRouter();
  const {
    docs,
    docsLoading,
    docsError,
    refreshDocs,
    openUpload,
    openDocument,
  } = useWorkspace();
  const { status: healthStatus, data: healthData } = useHealth();

  const [question, setQuestion] = useState('');

  const sortedDocs = useMemo(
    () =>
      [...docs].sort((a, b) =>
        (b.upload_timestamp ?? '').localeCompare(a.upload_timestamp ?? ''),
      ),
    [docs],
  );

  const recentDocs = sortedDocs.slice(0, 5);
  const totalChunks = docs.reduce((sum, doc) => sum + doc.total_chunks, 0);
  const totalPages = docs.reduce((sum, doc) => sum + doc.total_pages, 0);
  const hasDocs = docs.length > 0;

  const backendLabel =
    healthStatus === 'online'
      ? 'Connected'
      : healthStatus === 'offline'
        ? 'Offline'
        : 'Checking…';
  const backendHint =
    healthStatus === 'online'
      ? `${healthData?.embedding_provider ?? 'local'} embeddings`
      : healthStatus === 'offline'
        ? 'Start the API on port 8001'
        : 'Pinging backend…';

  function ask(questionText: string) {
    const trimmed = questionText.trim();
    if (!trimmed || !hasDocs) return;
    router.push(`/chat?q=${encodeURIComponent(trimmed)}`);
  }

  function openDoc(doc: DocRecord) {
    openDocument(doc.doc_id, doc.file_name);
    router.push('/chat');
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="animate-fade-up mx-auto w-full max-w-6xl space-y-5 px-4 py-6 sm:px-8 sm:py-8">
        {/* Hero */}
        <Card className="relative overflow-hidden p-6 sm:p-8">
          <div className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-accent/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-28 right-32 h-56 w-56 rounded-full bg-teal/15 blur-3xl" />
          <div className="relative z-10">
            <Badge variant="accent" className="gap-1.5 px-2.5 py-1 text-[10.5px]">
              <Sparkles className="h-3 w-3" />
              Grounded document AI
            </Badge>
            <h2 className="mt-3 text-[24px] font-semibold leading-tight tracking-tight text-text sm:text-[32px]">
              <span suppressHydrationWarning>{greeting()}</span> — what would you
              like to know?
            </h2>
            <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-muted">
              Ask questions across your indexed documents. Every answer comes
              back with exact page-level citations so you can verify it in
              seconds.
            </p>

            <form
              onSubmit={event => {
                event.preventDefault();
                ask(question);
              }}
              className="mt-5 flex flex-col gap-2 sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
                <label htmlFor="dashboard-question" className="sr-only">
                  Ask a question about your documents
                </label>
                <input
                  id="dashboard-question"
                  type="text"
                  value={question}
                  onChange={event => setQuestion(event.target.value)}
                  disabled={!hasDocs}
                  placeholder={
                    docsLoading
                      ? 'Loading your library…'
                      : hasDocs
                        ? 'Ask a question about your documents…'
                        : 'Upload a document to ask your first question…'
                  }
                  className="h-12 w-full rounded-xl border border-border bg-surface pl-10 pr-4 text-[13.5px] text-text shadow-[var(--cw-shadow-sm)] placeholder:text-faint transition-all duration-200 focus:border-accent/60 focus:outline-none focus:ring-4 focus:ring-accent/10 disabled:cursor-not-allowed disabled:bg-surface-2/50"
                />
              </div>
              <Button
                type="submit"
                size="lg"
                className="h-12 flex-none"
                icon={<Sparkles className="h-4 w-4" />}
                disabled={!hasDocs || !question.trim()}
              >
                Ask CiteWise
              </Button>
            </form>

            {hasDocs ? (
              <p className="mt-3 text-[11.5px] text-faint">
                Searches across all {docs.length} indexed document
                {docs.length === 1 ? '' : 's'} · answers include page
                citations.
              </p>
            ) : !docsLoading ? (
              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <Button
                  size="sm"
                  icon={<Upload className="h-3.5 w-3.5" />}
                  onClick={() => openUpload()}
                >
                  Upload documents
                </Button>
                <span className="text-[11.5px] text-faint">
                  PDF, DOCX, MD, CSV, TXT · up to 50 MB each
                </span>
              </div>
            ) : null}
          </div>
        </Card>

        {/* Stats */}
        <div className="animate-stagger grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <StatCard
            label="Documents"
            value={formatNumber(docs.length)}
            hint={
              docs.length === 0 ? 'Nothing indexed yet' : 'Indexed & searchable'
            }
            icon={<FileText className="h-4.5 w-4.5" />}
            tone="accent"
            loading={docsLoading}
          />
          <StatCard
            label="Chunks"
            value={formatNumber(totalChunks)}
            hint="Semantic passages"
            icon={<Layers className="h-4.5 w-4.5" />}
            tone="teal"
            loading={docsLoading}
          />
          <StatCard
            label="Pages"
            value={formatNumber(totalPages)}
            hint="Across all documents"
            icon={<BookOpen className="h-4.5 w-4.5" />}
            tone="amber"
            loading={docsLoading}
          />
          <StatCard
            label="Backend"
            value={backendLabel}
            hint={backendHint}
            icon={<Database className="h-4.5 w-4.5" />}
            tone={healthStatus === 'offline' ? 'amber' : 'green'}
          />
        </div>

        {/* Main grid */}
        <div className="grid gap-4 lg:grid-cols-3">
          {/* Recent documents */}
          <Card className="lg:col-span-2">
            <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
              <div className="min-w-0">
                <h3 className="text-[14px] font-semibold tracking-tight text-text">
                  Recent documents
                </h3>
                <p className="mt-0.5 text-[11.5px] text-faint">
                  Your latest indexed files
                </p>
              </div>
              <Link
                href="/library"
                className="inline-flex flex-none items-center gap-1 rounded-lg px-2 py-1.5 text-[12px] font-medium text-accent transition-colors hover:bg-accent-soft"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {docsLoading ? (
              <div className="divide-y divide-border">
                {[0, 1, 2, 3].map(i => (
                  <div key={i} className="flex items-center gap-3 px-5 py-3.5">
                    <Skeleton className="h-10 w-10 rounded-xl" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3 w-1/2" />
                      <Skeleton className="h-2.5 w-1/3" />
                    </div>
                    <Skeleton className="h-8 w-8 rounded-lg" />
                  </div>
                ))}
              </div>
            ) : docsError && docs.length === 0 ? (
              <div className="flex flex-col items-center gap-3 px-5 py-10 text-center">
                <p className="text-[13px] text-danger">
                  Could not load documents: {docsError}
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void refreshDocs()}
                >
                  Try again
                </Button>
              </div>
            ) : recentDocs.length === 0 ? (
              <EmptyState
                icon={<Upload className="h-6 w-6" />}
                title="No documents yet"
                description="Upload your first file to start searching, asking questions, and citing exact passages."
                action={
                  <Button
                    size="sm"
                    icon={<Upload className="h-3.5 w-3.5" />}
                    onClick={() => openUpload()}
                  >
                    Upload documents
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y divide-border">
                {recentDocs.map(doc => (
                  <li
                    key={doc.doc_id}
                    className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-2/50 sm:px-5"
                  >
                    <FileTypeIcon fileName={doc.file_name} size="md" />
                    <button
                      type="button"
                      onClick={() => openDoc(doc)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <span className="block truncate text-[13px] font-semibold text-text transition-colors group-hover:text-accent">
                        {doc.file_name}
                      </span>
                      <span className="mt-0.5 block truncate text-[11.5px] text-faint">
                        {getExt(doc.file_name).toUpperCase() ||
                          doc.file_type.toUpperCase()}{' '}
                        · {doc.total_pages} page
                        {doc.total_pages === 1 ? '' : 's'} ·{' '}
                        {doc.total_chunks} chunk
                        {doc.total_chunks === 1 ? '' : 's'}
                        {doc.upload_timestamp
                          ? ` · ${formatRelativeTime(doc.upload_timestamp)}`
                          : ''}
                      </span>
                    </button>
                    <div className="flex flex-none items-center gap-1">
                      <IconButton
                        label={`Open ${doc.file_name}`}
                        size="sm"
                        variant="secondary"
                        onClick={() => openDoc(doc)}
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                      </IconButton>
                      <IconButton
                        label={`Open ${doc.file_name} in Ask AI`}
                        size="sm"
                        onClick={() => openDoc(doc)}
                      >
                        <MessageSquareText className="h-3.5 w-3.5" />
                      </IconButton>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* Right column */}
          <div className="space-y-4">
            <Card className="p-5">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-soft text-accent">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
                <div>
                  <h3 className="text-[13.5px] font-semibold tracking-tight text-text">
                    Quick prompts
                  </h3>
                  <p className="text-[11px] text-faint">
                    {hasDocs
                      ? 'Start with a suggested question'
                      : 'Available once a document is indexed'}
                  </p>
                </div>
              </div>
              <div className="mt-4 space-y-1.5">
                {QUICK_PROMPTS.map(prompt => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={!hasDocs}
                    onClick={() => ask(prompt)}
                    className="group flex w-full items-center gap-2 rounded-xl border border-transparent px-3 py-2.5 text-left text-[12px] leading-snug text-muted transition-all duration-200 hover:border-border hover:bg-surface-2 hover:text-text disabled:pointer-events-none disabled:opacity-45"
                  >
                    <span className="min-w-0 flex-1">{prompt}</span>
                    <ArrowRight className="h-3.5 w-3.5 flex-none text-faint transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-accent" />
                  </button>
                ))}
              </div>
            </Card>

            <Card className="p-5">
              <h3 className="text-[13.5px] font-semibold tracking-tight text-text">
                How CiteWise works
              </h3>
              <ol className="mt-4 space-y-4">
                {[
                  {
                    title: 'Upload your documents',
                    text: 'PDF, DOCX, Markdown, CSV, and TXT files are parsed and chunked automatically.',
                  },
                  {
                    title: 'Ask in plain language',
                    text: 'Your question is matched against the most relevant passages in your library.',
                  },
                  {
                    title: 'Verify every claim',
                    text: 'Open any citation to jump straight to the highlighted passage in the original document.',
                  },
                ].map((step, index) => (
                  <li key={step.title} className="flex gap-3">
                    <span className="flex h-6 w-6 flex-none items-center justify-center rounded-lg bg-surface-2 font-mono text-[11px] font-bold text-muted">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-semibold text-text">
                        {step.title}
                      </p>
                      <p className="mt-0.5 text-[11.5px] leading-relaxed text-faint">
                        {step.text}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
