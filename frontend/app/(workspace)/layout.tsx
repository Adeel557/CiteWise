import type { ReactNode } from 'react';
import { WorkspaceProvider } from '@/components/providers/workspace-provider';
import { AppShell } from '@/components/layout/app-shell';
import { UploadDialog } from '@/components/library/upload-dialog';
import { GlobalDropOverlay } from '@/components/library/global-drop-overlay';

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return (
    <WorkspaceProvider>
      <AppShell>{children}</AppShell>
      <UploadDialog />
      <GlobalDropOverlay />
    </WorkspaceProvider>
  );
}
