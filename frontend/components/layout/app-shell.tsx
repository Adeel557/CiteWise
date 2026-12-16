'use client';

import { useState, useSyncExternalStore, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  LayoutDashboard,
  Library,
  Menu,
  MessageSquareText,
  Moon,
  Plus,
  Sparkles,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import { useWorkspace } from '@/components/providers/workspace-provider';
import { useTheme } from '@/components/providers/theme-provider';
import { useHealth } from '@/lib/hooks/use-health';
import { Button, FileTypeIcon, IconButton } from '@/components/ui/primitives';
import { cn, formatRelativeTime } from '@/lib/utils';

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/library', label: 'Library', icon: Library },
  { href: '/chat', label: 'Ask AI', icon: MessageSquareText },
];

const PAGE_TITLES: Record<string, { title: string; subtitle: string }> = {
  '/': { title: 'Dashboard', subtitle: 'Your document workspace at a glance' },
  '/library': { title: 'Document Library', subtitle: 'Manage and explore your indexed files' },
  '/chat': { title: 'Ask AI', subtitle: 'Grounded answers with verifiable citations' },
};

function isActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

/* ── Persisted sidebar state (localStorage as an external store) ────────── */

const SIDEBAR_KEY = 'citewise-sidebar';
const SIDEBAR_EVENT = 'citewise-sidebar-change';

function subscribeSidebar(onStoreChange: () => void): () => void {
  window.addEventListener(SIDEBAR_EVENT, onStoreChange);
  window.addEventListener('storage', onStoreChange);
  return () => {
    window.removeEventListener(SIDEBAR_EVENT, onStoreChange);
    window.removeEventListener('storage', onStoreChange);
  };
}

function getSidebarSnapshot(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === 'collapsed';
  } catch {
    return false;
  }
}

function getSidebarServerSnapshot(): boolean {
  return false;
}

/* ── Brand mark ─────────────────────────────────────────────────────────── */

export function BrandMark({
  compact = false,
  onNavigate,
}: {
  compact?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href="/"
      onClick={onNavigate}
      className="group flex min-w-0 items-center gap-2.5 rounded-xl outline-none"
      aria-label="CiteWise home"
    >
      <span className="relative flex h-9 w-9 flex-none items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#5b5bd6] via-[#6366f1] to-[#14b8a6] text-white shadow-[0_4px_12px_rgba(91,91,214,0.35)] transition-transform duration-300 group-hover:scale-105">
        <Sparkles className="h-4.5 w-4.5" strokeWidth={2.2} />
      </span>
      {!compact && (
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-semibold leading-tight tracking-tight text-text">
            CiteWise
          </span>
          <span className="block truncate text-[10px] font-medium uppercase tracking-[0.14em] text-faint">
            Document AI
          </span>
        </span>
      )}
    </Link>
  );
}

/* ── Sidebar ────────────────────────────────────────────────────────────── */

function SidebarContent({
  collapsed,
  onNavigate,
  onToggleCollapse,
  onCloseMobile,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
  onToggleCollapse?: () => void;
  onCloseMobile?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { docs, docsLoading, openUpload, openDocument } = useWorkspace();

  const recentDocs = [...docs]
    .sort((a, b) => (b.upload_timestamp ?? '').localeCompare(a.upload_timestamp ?? ''))
    .slice(0, 5);

  function openRecent(docId: string, fileName: string) {
    openDocument(docId, fileName);
    router.push('/chat');
    onNavigate?.();
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        className={cn(
          'flex h-16 flex-none items-center border-b border-border px-4',
          collapsed ? 'justify-center' : 'justify-between gap-2',
        )}
      >
        <BrandMark compact={collapsed} onNavigate={onCloseMobile} />
        {onCloseMobile && (
          <IconButton label="Close navigation" size="sm" onClick={onCloseMobile}>
            <X className="h-4 w-4" />
          </IconButton>
        )}
      </div>

      <div className={cn('flex-none space-y-4 p-3', collapsed && 'px-2.5')}>
        <Button
          size="md"
          className="w-full"
          icon={<Upload className="h-4 w-4" />}
          aria-label={collapsed ? 'Upload documents' : undefined}
          title={collapsed ? 'Upload documents' : undefined}
          onClick={() => {
            openUpload();
            onNavigate?.();
          }}
        >
          {collapsed ? '' : 'Upload documents'}
        </Button>

        {!collapsed && (
          <nav aria-label="Primary" className="space-y-0.5">
            {NAV_ITEMS.map(item => {
              const active = isActive(pathname, item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'group relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-all duration-200',
                    active
                      ? 'bg-accent-soft text-accent'
                      : 'text-muted hover:bg-surface-2 hover:text-text',
                  )}
                >
                  {active && (
                    <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-accent" />
                  )}
                  <Icon
                    className={cn(
                      'h-4 w-4 flex-none transition-transform duration-200 group-hover:scale-105',
                      active ? 'text-accent' : 'text-faint group-hover:text-text',
                    )}
                  />
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.href === '/library' && docs.length > 0 && (
                    <span className="rounded-full bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted">
                      {docs.length}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        )}
      </div>

      {!collapsed && (
        <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
          <div className="mb-2 flex items-center justify-between px-2">
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">
              Recent documents
            </span>
          </div>
          {docsLoading ? (
            <div className="space-y-1.5 px-1">
              {[0, 1, 2].map(i => (
                <div key={i} className="flex items-center gap-2.5 rounded-lg px-1 py-1.5">
                  <div className="skeleton h-7 w-7 rounded-lg" />
                  <div className="flex-1 space-y-1.5">
                    <div className="skeleton h-2.5 w-3/4" />
                    <div className="skeleton h-2 w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : recentDocs.length === 0 ? (
            <p className="px-2 py-3 text-[12px] leading-relaxed text-faint">
              Upload your first document to see it here.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {recentDocs.map(doc => (
                <li key={doc.doc_id}>
                  <button
                    type="button"
                    onClick={() => openRecent(doc.doc_id, doc.file_name)}
                    className="group flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left transition-colors duration-200 hover:bg-surface-2"
                  >
                    <FileTypeIcon fileName={doc.file_name} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] font-medium text-text">
                        {doc.file_name}
                      </span>
                      <span className="block truncate text-[11px] text-faint">
                        {doc.total_chunks} chunks
                        {doc.upload_timestamp
                          ? ` · ${formatRelativeTime(doc.upload_timestamp)}`
                          : ''}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {!collapsed && (
        <div className="flex-none border-t border-border p-3">
          <div className="flex items-center gap-2.5 rounded-xl bg-surface-2 px-3 py-2.5">
            <div className="flex h-7 w-7 flex-none items-center justify-center rounded-lg bg-surface text-accent shadow-[var(--cw-shadow-sm)]">
              <FileText className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-medium text-text">
                {docsLoading ? 'Loading…' : `${docs.length} document${docs.length === 1 ? '' : 's'}`}
              </p>
              <p className="text-[11px] text-faint">Indexed and ready</p>
            </div>
          </div>
        </div>
      )}

      {!collapsed && onToggleCollapse && (
        <div className="flex-none border-t border-border px-3 py-2">
          <button
            type="button"
            onClick={onToggleCollapse}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[12px] font-medium text-faint transition-colors hover:bg-surface-2 hover:text-text"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Collapse sidebar
          </button>
        </div>
      )}

      {collapsed && onToggleCollapse && (
        <div className="mt-auto flex-none border-t border-border p-2">
          <IconButton
            label="Expand sidebar"
            className="w-full"
            onClick={onToggleCollapse}
          >
            <ChevronRight className="h-4 w-4" />
          </IconButton>
        </div>
      )}
    </div>
  );
}

/* ── App shell ──────────────────────────────────────────────────────────── */

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { status, data } = useHealth();
  const { docs, openUpload, clearChat } = useWorkspace();

  const collapsed = useSyncExternalStore(
    subscribeSidebar,
    getSidebarSnapshot,
    getSidebarServerSnapshot,
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  function toggleCollapse() {
    try {
      localStorage.setItem(
        SIDEBAR_KEY,
        collapsed ? 'expanded' : 'collapsed',
      );
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new Event(SIDEBAR_EVENT));
  }

  const pageMeta = PAGE_TITLES[pathname] ?? {
    title: 'CiteWise',
    subtitle: 'AI document workspace',
  };

  const statusLabel =
    status === 'online' ? 'Connected' : status === 'offline' ? 'Offline' : 'Checking…';
  const statusTitle =
    status === 'online' && data
      ? `Backend connected · ${data.embedding_provider} embeddings · collection “${data.collection}”`
      : status === 'offline'
        ? 'Backend offline — start the FastAPI server on port 8001'
        : 'Checking backend connection';

  return (
    <div className="flex h-dvh overflow-hidden bg-bg">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          'hidden flex-none border-r border-border bg-surface transition-[width] duration-300 ease-[var(--cw-ease)] md:block',
          collapsed ? 'w-[72px]' : 'w-64',
        )}
      >
        <SidebarContent collapsed={collapsed} onToggleCollapse={toggleCollapse} />
      </aside>

      {/* Mobile sidebar drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[90] md:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
            className="animate-fade-in absolute inset-0 bg-[var(--cw-overlay)] backdrop-blur-[2px]"
          />
          <div className="animate-slide-in-right absolute inset-y-0 left-0 w-[280px] max-w-[85vw] border-r border-border bg-surface shadow-[var(--cw-shadow-lg)]">
            <SidebarContent
              collapsed={false}
              onNavigate={() => setMobileOpen(false)}
              onCloseMobile={() => setMobileOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 flex-none items-center gap-2 border-b border-border bg-surface/80 px-3 backdrop-blur-md sm:px-5">
          <IconButton
            label="Open navigation"
            className="md:hidden"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="h-4.5 w-4.5" />
          </IconButton>

          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[15px] font-semibold tracking-tight text-text">
              {pageMeta.title}
            </h1>
            <p className="hidden truncate text-[11.5px] text-faint sm:block">
              {pageMeta.subtitle}
            </p>
          </div>

          <div className="flex flex-none items-center gap-1.5 sm:gap-2">
            <span
              title={statusTitle}
              className="hidden items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1.5 text-[11px] font-medium text-muted sm:inline-flex"
            >
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  status === 'online' && 'bg-success',
                  status === 'offline' && 'bg-danger',
                  status === 'checking' && 'bg-faint',
                )}
              />
              {statusLabel}
            </span>

            <IconButton
              label="Upload documents"
              variant="secondary"
              className="sm:hidden"
              onClick={() => openUpload()}
            >
              <Upload className="h-4 w-4" />
            </IconButton>

            <IconButton
              label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              variant="secondary"
              onClick={toggleTheme}
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </IconButton>

            <Button
              size="sm"
              className="hidden sm:inline-flex"
              icon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => {
                clearChat();
                router.push('/chat');
              }}
              disabled={docs.length === 0 && pathname === '/chat'}
            >
              New question
            </Button>
          </div>
        </header>

        <main className="flex min-h-0 flex-1 flex-col overflow-hidden">{children}</main>
      </div>
    </div>
  );
}
