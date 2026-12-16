'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  BookOpen,
  FileText,
  LayoutGrid,
  List,
  MessageSquareText,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useWorkspace } from '@/components/providers/workspace-provider';
import { useToast } from '@/components/providers/toast-provider';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  FileTypeIcon,
  IconButton,
  Skeleton,
} from '@/components/ui/primitives';
import { ConfirmDialog } from '@/components/ui/dialog';
import { cn, formatDate, formatNumber, getExt } from '@/lib/utils';
import type { DocRecord } from '@/lib/types';

type SortKey = 'newest' | 'name' | 'pages' | 'chunks';
type ViewMode = 'grid' | 'list';

const TYPE_FILTERS = ['all', 'pdf', 'docx', 'md', 'csv', 'txt'] as const;

function normalizeExt(fileName: string): string {
  const ext = getExt(fileName);
  return ext === 'markdown' ? 'md' : ext;
}

function typeLabel(ext: string): string {
  return ext ? ext.toUpperCase() : 'FILE';
}

function DocActions({
  doc,
  onOpen,
  onAsk,
  onDelete,
  compact = false,
}: {
  doc: DocRecord;
  onOpen: (doc: DocRecord) => void;
  onAsk: (doc: DocRecord) => void;
  onDelete: (doc: DocRecord) => void;
  compact?: boolean;
}) {
  return (
    <div className="flex flex-none items-center gap-1">
      <Button
        variant="secondary"
        size="sm"
        icon={<BookOpen className="h-3.5 w-3.5" />}
        onClick={() => onOpen(doc)}
      >
        <span className={compact ? 'sr-only' : ''}>Open</span>
      </Button>
      <IconButton
        label={`Open ${doc.file_name} in Ask AI`}
        size="sm"
        onClick={() => onAsk(doc)}
      >
        <MessageSquareText className="h-3.5 w-3.5" />
      </IconButton>
      <IconButton
        label={`Delete ${doc.file_name}`}
        size="sm"
        className="hover:bg-danger-soft hover:text-danger"
        onClick={() => onDelete(doc)}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </IconButton>
    </div>
  );
}

function DocumentCard({
  doc,
  onOpen,
  onAsk,
  onDelete,
}: {
  doc: DocRecord;
  onOpen: (doc: DocRecord) => void;
  onAsk: (doc: DocRecord) => void;
  onDelete: (doc: DocRecord) => void;
}) {
  const ext = normalizeExt(doc.file_name);
  return (
    <Card className="group flex flex-col p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-[var(--cw-shadow-md)]">
      <div className="flex items-start gap-3">
        <FileTypeIcon fileName={doc.file_name} size="lg" />
        <div className="min-w-0 flex-1">
          <p
            className="line-clamp-2 text-[13.5px] font-semibold leading-snug tracking-tight text-text"
            title={doc.file_name}
          >
            {doc.file_name}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <Badge variant="neutral">{typeLabel(ext)}</Badge>
            <Badge variant={doc.status === 'ready' ? 'success' : 'warning'}>
              {doc.status || 'ready'}
            </Badge>
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-4 text-[11.5px] text-muted">
        <span>
          <span className="font-mono font-semibold text-text">
            {formatNumber(doc.total_pages)}
          </span>{' '}
          page{doc.total_pages === 1 ? '' : 's'}
        </span>
        <span>
          <span className="font-mono font-semibold text-text">
            {formatNumber(doc.total_chunks)}
          </span>{' '}
          chunk{doc.total_chunks === 1 ? '' : 's'}
        </span>
        <span className="ml-auto text-[11px] text-faint">
          {formatDate(doc.upload_timestamp)}
        </span>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3">
        <Button
          variant="secondary"
          size="sm"
          icon={<BookOpen className="h-3.5 w-3.5" />}
          onClick={() => onOpen(doc)}
        >
          Open
        </Button>
        <div className="flex items-center gap-1">
          <IconButton
            label={`Open ${doc.file_name} in Ask AI`}
            size="sm"
            onClick={() => onAsk(doc)}
          >
            <MessageSquareText className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton
            label={`Delete ${doc.file_name}`}
            size="sm"
            className="hover:bg-danger-soft hover:text-danger"
            onClick={() => onDelete(doc)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </IconButton>
        </div>
      </div>
    </Card>
  );
}

function DocumentRow({
  doc,
  onOpen,
  onAsk,
  onDelete,
}: {
  doc: DocRecord;
  onOpen: (doc: DocRecord) => void;
  onAsk: (doc: DocRecord) => void;
  onDelete: (doc: DocRecord) => void;
}) {
  const ext = normalizeExt(doc.file_name);
  return (
    <div className="group flex items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3 shadow-[var(--cw-shadow-sm)] transition-all duration-200 hover:border-border-strong hover:shadow-[var(--cw-shadow-md)]">
      <FileTypeIcon fileName={doc.file_name} size="md" />
      <div className="min-w-0 flex-1">
        <p
          className="truncate text-[13px] font-semibold text-text"
          title={doc.file_name}
        >
          {doc.file_name}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-faint">
          <Badge variant="neutral">{typeLabel(ext)}</Badge>
          <span className="font-mono">{doc.total_pages} p.</span>
          <span className="font-mono">{doc.total_chunks} chunks</span>
          <span className="hidden sm:inline">
            {formatDate(doc.upload_timestamp)}
          </span>
        </div>
      </div>
      <DocActions
        doc={doc}
        onOpen={onOpen}
        onAsk={onAsk}
        onDelete={onDelete}
        compact
      />
    </div>
  );
}

function GridSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {[0, 1, 2, 3, 4, 5].map(i => (
        <Card key={i} className="p-4">
          <div className="flex items-start gap-3">
            <Skeleton className="h-12 w-12 rounded-xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3.5 w-4/5" />
              <Skeleton className="h-2.5 w-1/2" />
            </div>
          </div>
          <div className="mt-4 flex gap-4">
            <Skeleton className="h-3 w-14" />
            <Skeleton className="h-3 w-16" />
            <Skeleton className="ml-auto h-3 w-20" />
          </div>
          <div className="mt-4 flex items-center gap-2 border-t border-border pt-3">
            <Skeleton className="h-8 w-16 rounded-lg" />
            <div className="ml-auto flex gap-1">
              <Skeleton className="h-7 w-7 rounded-lg" />
              <Skeleton className="h-7 w-7 rounded-lg" />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

export function LibraryView() {
  const router = useRouter();
  const { toast } = useToast();
  const {
    docs,
    docsLoading,
    docsError,
    refreshDocs,
    removeDoc,
    openUpload,
    openDocument,
    closeTab,
  } = useWorkspace();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<(typeof TYPE_FILTERS)[number]>('all');
  const [sort, setSort] = useState<SortKey>('newest');
  const [view, setView] = useState<ViewMode>('grid');
  const [deleteTarget, setDeleteTarget] = useState<DocRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: docs.length };
    for (const doc of docs) {
      const ext = normalizeExt(doc.file_name);
      map[ext] = (map[ext] ?? 0) + 1;
    }
    return map;
  }, [docs]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = docs.filter(doc => {
      const ext = normalizeExt(doc.file_name);
      if (typeFilter !== 'all' && ext !== typeFilter) return false;
      if (query && !doc.file_name.toLowerCase().includes(query)) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sort) {
        case 'name':
          return a.file_name.localeCompare(b.file_name);
        case 'pages':
          return b.total_pages - a.total_pages;
        case 'chunks':
          return b.total_chunks - a.total_chunks;
        case 'newest':
        default:
          return (b.upload_timestamp ?? '').localeCompare(
            a.upload_timestamp ?? '',
          );
      }
    });
  }, [docs, search, typeFilter, sort]);

  const hasFilters = search.trim() !== '' || typeFilter !== 'all';

  function handleOpen(doc: DocRecord) {
    openDocument(doc.doc_id, doc.file_name);
    router.push('/chat');
  }

  function handleAsk(doc: DocRecord) {
    openDocument(doc.doc_id, doc.file_name);
    router.push('/chat');
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const ok = await removeDoc(deleteTarget.doc_id);
    setDeleting(false);
    if (ok) {
      closeTab(deleteTarget.doc_id);
      toast(`Deleted “${deleteTarget.file_name}”`, 'success');
      setDeleteTarget(null);
    }
  }

  function clearFilters() {
    setSearch('');
    setTypeFilter('all');
  }

  const totalChunks = docs.reduce((sum, doc) => sum + doc.total_chunks, 0);
  const totalPages = docs.reduce((sum, doc) => sum + doc.total_pages, 0);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="animate-fade-up mx-auto w-full max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-[22px] font-semibold tracking-tight text-text sm:text-[26px]">
              Your documents
            </h2>
            <p className="mt-1 text-[13px] text-muted">
              {docsLoading
                ? 'Loading your library…'
                : docs.length === 0
                  ? 'Upload files to build your searchable knowledge base.'
                  : `${docs.length} document${docs.length === 1 ? '' : 's'} · ${formatNumber(
                      totalChunks,
                    )} chunk${totalChunks === 1 ? '' : 's'} · ${formatNumber(
                      totalPages,
                    )} page${totalPages === 1 ? '' : 's'} indexed`}
            </p>
          </div>
          <div className="flex flex-none items-center gap-2">
            <IconButton
              label="Refresh documents"
              variant="secondary"
              onClick={() => void refreshDocs()}
              disabled={docsLoading}
            >
              <RefreshCw
                className={cn('h-4 w-4', docsLoading && 'animate-spin')}
              />
            </IconButton>
            <Button
              size="md"
              icon={<Upload className="h-4 w-4" />}
              onClick={() => openUpload()}
            >
              Upload documents
            </Button>
          </div>
        </div>

        {/* Error banner */}
        {docsError && !docsLoading && (
          <div
            role="alert"
            className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl border border-danger/30 bg-danger-soft px-4 py-3 text-[12.5px] text-danger"
          >
            <AlertTriangle className="h-4 w-4 flex-none" />
            <span className="min-w-0 flex-1 break-words">
              Could not load documents: {docsError}
            </span>
            <Button
              variant="secondary"
              size="sm"
              icon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => void refreshDocs()}
            >
              Retry
            </Button>
          </div>
        )}

        {/* Toolbar */}
        {(docs.length > 0 || docsLoading) && (
          <div className="mt-6 flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
                <input
                  type="search"
                  value={search}
                  onChange={event => setSearch(event.target.value)}
                  placeholder="Search documents…"
                  aria-label="Search documents by name"
                  className="h-10 w-full rounded-xl border border-border bg-surface pl-9 pr-9 text-[13px] text-text shadow-[var(--cw-shadow-sm)] placeholder:text-faint transition-colors focus:border-accent/60 focus:outline-none focus:ring-4 focus:ring-accent/10"
                />
                {search && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-faint transition-colors hover:bg-surface-2 hover:text-text"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-border bg-surface p-1 shadow-[var(--cw-shadow-sm)]">
                {TYPE_FILTERS.map(type => {
                  const active = typeFilter === type;
                  const count = counts[type] ?? 0;
                  return (
                    <button
                      key={type}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setTypeFilter(type)}
                      className={cn(
                        'inline-flex flex-none items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11.5px] font-medium transition-all duration-200',
                        active
                          ? 'bg-accent-soft text-accent shadow-[var(--cw-shadow-sm)]'
                          : 'text-muted hover:bg-surface-2 hover:text-text',
                      )}
                    >
                      {type === 'all' ? 'All' : type.toUpperCase()}
                      {count > 0 && (
                        <span
                          className={cn(
                            'font-mono text-[10px]',
                            active ? 'text-accent' : 'text-faint',
                          )}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="ml-auto flex items-center gap-2">
                <select
                  value={sort}
                  onChange={event => setSort(event.target.value as SortKey)}
                  aria-label="Sort documents"
                  className="h-10 rounded-xl border border-border bg-surface px-3 text-[12px] font-medium text-muted shadow-[var(--cw-shadow-sm)] transition-colors hover:border-border-strong focus:border-accent/60 focus:outline-none focus:ring-4 focus:ring-accent/10"
                >
                  <option value="newest">Newest first</option>
                  <option value="name">Name A–Z</option>
                  <option value="pages">Most pages</option>
                  <option value="chunks">Most chunks</option>
                </select>

                <div className="flex items-center gap-0.5 rounded-xl border border-border bg-surface p-1 shadow-[var(--cw-shadow-sm)]">
                  <button
                    type="button"
                    aria-label="Grid view"
                    aria-pressed={view === 'grid'}
                    onClick={() => setView('grid')}
                    className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-lg transition-all',
                      view === 'grid'
                        ? 'bg-accent-soft text-accent'
                        : 'text-faint hover:bg-surface-2 hover:text-text',
                    )}
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="List view"
                    aria-pressed={view === 'list'}
                    onClick={() => setView('list')}
                    className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-lg transition-all',
                      view === 'list'
                        ? 'bg-accent-soft text-accent'
                        : 'text-faint hover:bg-surface-2 hover:text-text',
                    )}
                  >
                    <List className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Content */}
        <div className="mt-5">
          {docsLoading ? (
            <GridSkeleton />
          ) : docs.length === 0 ? (
            <Card className="mt-2">
              <EmptyState
                icon={<FileText className="h-6 w-6" />}
                title="Your library is empty"
                description="Upload PDFs, Word documents, Markdown, CSV, or text files. CiteWise will extract, chunk, and index them so you can ask questions with citations."
                action={
                  <div className="flex flex-col items-center gap-3">
                    <Button
                      size="lg"
                      icon={<Upload className="h-4 w-4" />}
                      onClick={() => openUpload()}
                    >
                      Upload your first document
                    </Button>
                    <p className="text-[11.5px] text-faint">
                      PDF · DOCX · MD · CSV · TXT · up to 50 MB each
                    </p>
                  </div>
                }
              />
            </Card>
          ) : filtered.length === 0 ? (
            <Card>
              <EmptyState
                icon={<Search className="h-6 w-6" />}
                title="No documents match your filters"
                description="Try a different search term or clear the active filters to see your whole library."
                action={
                  <Button variant="secondary" size="sm" onClick={clearFilters}>
                    Clear filters
                  </Button>
                }
              />
            </Card>
          ) : view === 'grid' ? (
            <div className="animate-stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map(doc => (
                <DocumentCard
                  key={doc.doc_id}
                  doc={doc}
                  onOpen={handleOpen}
                  onAsk={handleAsk}
                  onDelete={setDeleteTarget}
                />
              ))}
            </div>
          ) : (
            <div className="animate-stagger space-y-2">
              {filtered.map(doc => (
                <DocumentRow
                  key={doc.doc_id}
                  doc={doc}
                  onOpen={handleOpen}
                  onAsk={handleAsk}
                  onDelete={setDeleteTarget}
                />
              ))}
            </div>
          )}
        </div>

        {hasFilters && filtered.length > 0 && !docsLoading && (
          <p className="mt-4 text-center text-[11.5px] text-faint">
            Showing {filtered.length} of {docs.length} document
            {docs.length === 1 ? '' : 's'}
          </p>
        )}
      </div>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete document?"
        description={
          deleteTarget
            ? `This removes “${deleteTarget.file_name}” and all ${deleteTarget.total_chunks} indexed chunk${deleteTarget.total_chunks === 1 ? '' : 's'} from your library. This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete document"
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />
    </div>
  );
}
