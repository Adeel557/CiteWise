'use client';

import { useEffect, useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { useWorkspace } from '@/components/providers/workspace-provider';

export function GlobalDropOverlay() {
  const { uploadOpen, openUpload } = useWorkspace();
  const [active, setActive] = useState(false);
  const depthRef = useRef(0);

  useEffect(() => {
    if (uploadOpen) {
      depthRef.current = 0;
      return;
    }

    const hasFiles = (event: DragEvent) =>
      Array.from(event.dataTransfer?.types ?? []).includes('Files');

    const onDragEnter = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      depthRef.current += 1;
      setActive(true);
    };

    const onDragOver = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    };

    const onDragLeave = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      depthRef.current = Math.max(0, depthRef.current - 1);
      if (depthRef.current === 0) setActive(false);
    };

    const onDrop = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      depthRef.current = 0;
      setActive(false);
      const files = Array.from(event.dataTransfer?.files ?? []);
      if (files.length) openUpload(files);
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);

    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [openUpload, uploadOpen]);

  if (!active || uploadOpen) return null;

  return (
    <div className="animate-fade-in pointer-events-none fixed inset-0 z-[95] flex items-center justify-center bg-[var(--cw-overlay)] p-6 backdrop-blur-sm">
      <div className="animate-scale-in flex flex-col items-center rounded-3xl border-2 border-dashed border-accent bg-surface/95 px-10 py-10 text-center shadow-[var(--cw-shadow-lg)]">
        <div className="animate-float mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <Upload className="h-6 w-6" />
        </div>
        <p className="text-lg font-semibold tracking-tight text-text">
          Drop to add to your library
        </p>
        <p className="mt-1.5 text-[13px] text-muted">
          PDF, DOCX, MD, CSV, or TXT · up to 50 MB each
        </p>
      </div>
    </div>
  );
}
