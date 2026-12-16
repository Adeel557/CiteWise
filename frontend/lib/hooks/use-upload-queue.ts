'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { uploadDocuments } from '@/lib/api';
import { formatBytes, getExt } from '@/lib/utils';
import type { UploadQueueItem } from '@/lib/types';

const SUPPORTED_EXTENSIONS = new Set(['pdf', 'docx', 'md', 'markdown', 'csv', 'txt']);
const MAX_UPLOAD_MB = 50;

let counter = 0;
const nextId = () => `upload-${Date.now()}-${++counter}`;

export function useUploadQueue(onUploaded: () => void) {
  const [queue, setQueue] = useState<UploadQueueItem[]>([]);
  const queueRef = useRef<UploadQueueItem[]>([]);
  const processingRef = useRef(false);
  const onUploadedRef = useRef(onUploaded);

  useEffect(() => {
    onUploadedRef.current = onUploaded;
  }, [onUploaded]);

  const commit = useCallback((next: UploadQueueItem[]) => {
    queueRef.current = next;
    setQueue(next);
  }, []);

  const updateItem = useCallback(
    (id: string, patch: Partial<UploadQueueItem>) => {
      commit(
        queueRef.current.map(item =>
          item.id === id ? { ...item, ...patch } : item,
        ),
      );
    },
    [commit],
  );

  // Uploads run one file at a time so every file gets a definite result.
  const pump = useCallback(async () => {
    if (processingRef.current) return;
    let next = queueRef.current.find(item => item.status === 'queued');
    if (!next) return;

    processingRef.current = true;
    try {
      while (next) {
        const current = next;
        updateItem(current.id, { status: 'uploading', error: undefined });
        try {
          const res = await uploadDocuments([current.file]);
          const result = res.results[0];
          if (result && result.status === 'ready') {
            updateItem(current.id, {
              status: 'ready',
              message: result.message,
              docId: result.doc_id,
            });
            onUploadedRef.current();
          } else {
            updateItem(current.id, {
              status: 'error',
              error: result?.error ?? result?.message ?? 'Indexing failed',
            });
          }
        } catch (err) {
          updateItem(current.id, {
            status: 'error',
            error: err instanceof Error ? err.message : 'Upload failed',
          });
        }
        next = queueRef.current.find(item => item.status === 'queued');
      }
    } finally {
      processingRef.current = false;
    }
  }, [updateItem]);

  const addFiles = useCallback(
    (files: File[]) => {
      if (!files.length) return;
      const items: UploadQueueItem[] = files.map(file => {
        const ext = getExt(file.name);
        let error: string | undefined;
        if (!SUPPORTED_EXTENSIONS.has(ext)) {
          error = `Unsupported file type .${ext || '?'}. Accepted: PDF, DOCX, MD, CSV, TXT.`;
        } else if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
          error = `File is ${formatBytes(file.size)}. Maximum size is ${MAX_UPLOAD_MB} MB.`;
        }
        return {
          id: nextId(),
          file,
          status: error ? 'error' : 'queued',
          error,
        };
      });
      commit([...queueRef.current, ...items]);
      void pump();
    },
    [commit, pump],
  );

  const retryItem = useCallback(
    (id: string) => {
      commit(
        queueRef.current.map(item =>
          item.id === id
            ? { ...item, status: 'queued', error: undefined, message: undefined }
            : item,
        ),
      );
      void pump();
    },
    [commit, pump],
  );

  const removeItem = useCallback(
    (id: string) => {
      commit(
        queueRef.current.filter(
          item => !(item.id === id && item.status !== 'uploading'),
        ),
      );
    },
    [commit],
  );

  const clearFinished = useCallback(() => {
    commit(
      queueRef.current.filter(
        item => item.status === 'queued' || item.status === 'uploading',
      ),
    );
  }, [commit]);

  const reset = useCallback(() => {
    if (processingRef.current) return;
    commit([]);
  }, [commit]);

  const active = queue.some(
    item => item.status === 'queued' || item.status === 'uploading',
  );
  const stats = {
    total: queue.length,
    ready: queue.filter(i => i.status === 'ready').length,
    failed: queue.filter(i => i.status === 'error').length,
    active,
  };

  return {
    queue,
    addFiles,
    retryItem,
    removeItem,
    clearFinished,
    reset,
    stats,
  };
}
