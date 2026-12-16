'use client';

import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileUp,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useWorkspace } from '@/components/providers/workspace-provider';
import { useToast } from '@/components/providers/toast-provider';
import { useUploadQueue } from '@/lib/hooks/use-upload-queue';
import { Dialog } from '@/components/ui/dialog';
import {
  Badge,
  Button,
  FileTypeIcon,
  IconButton,
  IndeterminateBar,
  Spinner,
} from '@/components/ui/primitives';
import { cn, formatBytes } from '@/lib/utils';

const ACCEPT = '.pdf,.docx,.md,.markdown,.csv,.txt';

export function UploadDialog() {
  const { uploadOpen, uploadInitialFiles, closeUpload, refreshDocs } = useWorkspace();
  const { toast } = useToast();

  const { queue, addFiles, retryItem, removeItem, clearFinished, reset, stats } =
    useUploadQueue(() => {
      void refreshDocs(true);
    });

  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const handledRef = useRef<File[] | null>(null);
  const wasOpenRef = useRef(false);
  const pendingResetRef = useRef(false);
  const prevReadyRef = useRef(0);
  const prevFailedRef = useRef(0);

  // Seed files dropped onto the global overlay / selected from a page CTA.
  useEffect(() => {
    if (uploadOpen) {
      wasOpenRef.current = true;
      if (
        uploadInitialFiles.length > 0 &&
        handledRef.current !== uploadInitialFiles
      ) {
        handledRef.current = uploadInitialFiles;
        addFiles(uploadInitialFiles);
      }
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      handledRef.current = null;
      if (stats.active) {
        pendingResetRef.current = true;
      } else {
        reset();
      }
    }
  }, [uploadOpen, uploadInitialFiles, addFiles, reset, stats.active]);

  useEffect(() => {
    if (!stats.active && pendingResetRef.current && !uploadOpen) {
      pendingResetRef.current = false;
      reset();
    }
  }, [stats.active, uploadOpen, reset]);

  // Toast completion summaries when the queue settles.
  useEffect(() => {
    if (stats.active) return;
    if (stats.ready > prevReadyRef.current) {
      toast(
        `${stats.ready} file${stats.ready === 1 ? '' : 's'} indexed and ready`,
        'success',
      );
    } else if (stats.failed > prevFailedRef.current) {
      toast(`${stats.failed} upload${stats.failed === 1 ? '' : 's'} failed`, 'error');
    }
    prevReadyRef.current = stats.ready;
    prevFailedRef.current = stats.failed;
  }, [stats.active, stats.ready, stats.failed, toast]);

  useEffect(() => {
    if (!uploadOpen && !stats.active) {
      prevReadyRef.current = 0;
      prevFailedRef.current = 0;
    }
  }, [uploadOpen, stats.active]);

  function handleFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList);
    if (files.length) addFiles(files);
  }

  function onDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer.files?.length) handleFiles(event.dataTransfer.files);
  }

  const hasFinished = queue.some(i => i.status === 'ready' || i.status === 'error');

  return (
    <Dialog
      open={uploadOpen}
      onClose={closeUpload}
      title="Add documents"
      description="Upload files to your library. Each file is chunked, embedded, and indexed for search and chat."
      className="sm:max-w-xl"
    >
      <div className="space-y-4 p-5">
        {/* Dropzone */}
        <div
          onDragOver={e => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragEnter={e => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={e => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false);
          }}
          onDrop={onDrop}
          className={cn(
            'relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-8 text-center transition-all duration-300',
            dragging
              ? 'scale-[1.01] border-accent bg-accent-soft'
              : 'border-border bg-surface-2/50 hover:border-border-strong',
          )}
        >
          <div
            className={cn(
              'mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-surface text-accent shadow-[var(--cw-shadow-sm)] transition-transform duration-300',
              dragging && 'animate-float scale-110',
            )}
          >
            <Upload className="h-5 w-5" />
          </div>
          <p className="text-[13.5px] font-medium text-text">
            {dragging ? 'Drop files to upload' : 'Drag and drop files here'}
          </p>
          <p className="mt-1 text-[12px] text-faint">
            PDF, DOCX, MD, CSV, TXT · up to 50 MB each
          </p>
          <Button
            variant="secondary"
            size="sm"
            className="mt-4"
            icon={<FileUp className="h-3.5 w-3.5" />}
            onClick={() => inputRef.current?.click()}
          >
            Browse files
          </Button>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={ACCEPT}
            className="hidden"
            onChange={e => {
              if (e.target.files?.length) handleFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </div>

        {/* Queue header */}
        {queue.length > 0 && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.12em] text-faint">
                Files · {queue.length}
              </h3>
              {stats.active && <Spinner className="h-3.5 w-3.5 text-accent" />}
            </div>
            {hasFinished && !stats.active && (
              <button
                type="button"
                onClick={clearFinished}
                className="text-[11.5px] font-medium text-faint transition-colors hover:text-text"
              >
                Clear finished
              </button>
            )}
          </div>
        )}

        {stats.active && <IndeterminateBar />}

        {/* Queue */}
        {queue.length > 0 && (
          <ul className="max-h-64 space-y-2 overflow-y-auto pr-0.5">
            {queue.map(item => (
              <li
                key={item.id}
                className={cn(
                  'animate-fade-up flex items-start gap-3 rounded-xl border px-3 py-2.5 transition-colors duration-200',
                  item.status === 'error'
                    ? 'border-danger/30 bg-danger-soft/50'
                    : item.status === 'ready'
                      ? 'border-success/25 bg-success-soft/40'
                      : 'border-border bg-surface',
                )}
              >
                <FileTypeIcon fileName={item.file.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-medium text-text">
                    {item.file.name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-faint">
                    {formatBytes(item.file.size)}
                    {item.status === 'queued' && ' · Queued'}
                    {item.status === 'uploading' && ' · Indexing…'}
                    {item.status === 'ready' && ' · Ready'}
                    {item.status === 'error' && ' · Failed'}
                  </p>
                  {item.status === 'uploading' && (
                    <div className="mt-2">
                      <IndeterminateBar />
                    </div>
                  )}
                  {item.error && (
                    <p className="mt-1.5 flex items-start gap-1 text-[11.5px] leading-snug text-danger">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 flex-none" />
                      <span className="min-w-0 break-words">{item.error}</span>
                    </p>
                  )}
                </div>
                <div className="flex flex-none items-center gap-1">
                  {item.status === 'uploading' && (
                    <Badge variant="accent">Working</Badge>
                  )}
                  {item.status === 'ready' && (
                    <CheckCircle2 className="animate-pop h-4 w-4 text-success" />
                  )}
                  {item.status === 'error' && (
                    <>
                      <IconButton
                        label="Retry upload"
                        size="sm"
                        onClick={() => retryItem(item.id)}
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </IconButton>
                      <IconButton
                        label="Remove file"
                        size="sm"
                        onClick={() => removeItem(item.id)}
                      >
                        <X className="h-3.5 w-3.5" />
                      </IconButton>
                    </>
                  )}
                  {item.status === 'ready' && (
                    <IconButton
                      label="Remove from list"
                      size="sm"
                      onClick={() => removeItem(item.id)}
                    >
                      <X className="h-3.5 w-3.5" />
                    </IconButton>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
          <p className="text-[11.5px] text-faint">
            {stats.total === 0
              ? 'No files selected yet'
              : stats.active
                ? 'Indexing in progress — you can keep this open'
                : `${stats.ready} ready${stats.failed ? ` · ${stats.failed} failed` : ''}`}
          </p>
          <div className="flex items-center gap-2">
            {stats.ready > 0 && !stats.active && (
              <Button
                variant="ghost"
                size="sm"
                icon={<Trash2 className="h-3.5 w-3.5" />}
                onClick={clearFinished}
              >
                Clear
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={closeUpload}>
              {stats.active ? 'Run in background' : 'Done'}
            </Button>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
