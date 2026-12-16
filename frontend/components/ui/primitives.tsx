'use client';

import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  ReactNode,
} from 'react';
import { Loader2 } from 'lucide-react';
import { cn, getExt } from '@/lib/utils';

/* ── Button ─────────────────────────────────────────────────────────────── */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-accent text-white shadow-sm hover:bg-accent-hover dark:text-[#0b0d12]',
  secondary:
    'border border-border bg-surface text-text shadow-sm hover:border-border-strong hover:bg-surface-2',
  ghost: 'text-muted hover:bg-surface-2 hover:text-text',
  danger:
    'bg-danger text-white shadow-sm hover:opacity-90 dark:text-[#0b0d12]',
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 gap-1.5 rounded-lg px-3 text-xs',
  md: 'h-10 gap-2 rounded-xl px-4 text-[13px]',
  lg: 'h-11 gap-2 rounded-xl px-5 text-sm',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  className,
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex select-none items-center justify-center font-medium transition-all duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50',
        BUTTON_VARIANTS[variant],
        BUTTON_SIZES[size],
        className,
      )}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {children}
    </button>
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  variant?: 'ghost' | 'secondary';
  size?: 'sm' | 'md';
}

export function IconButton({
  label,
  variant = 'ghost',
  size = 'md',
  className,
  children,
  type = 'button',
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex flex-none items-center justify-center rounded-lg text-muted transition-all duration-200 active:scale-95 disabled:pointer-events-none disabled:opacity-40',
        size === 'sm' ? 'h-7 w-7' : 'h-9 w-9',
        variant === 'ghost'
          ? 'hover:bg-surface-2 hover:text-text'
          : 'border border-border bg-surface shadow-sm hover:border-border-strong hover:bg-surface-2 hover:text-text',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/* ── Badge ──────────────────────────────────────────────────────────────── */

type BadgeVariant = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';

const BADGE_VARIANTS: Record<BadgeVariant, string> = {
  neutral: 'bg-surface-2 text-muted',
  accent: 'bg-accent-soft text-accent',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
};

export function Badge({
  variant = 'neutral',
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
        BADGE_VARIANTS[variant],
        className,
      )}
      {...rest}
    >
      {children}
    </span>
  );
}

/* ── Loading helpers ────────────────────────────────────────────────────── */

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton', className)} aria-hidden="true" />;
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn('h-4 w-4 animate-spin', className)} />;
}

export function IndeterminateBar({ className }: { className?: string }) {
  return (
    <div className={cn('progress-track', className)} role="progressbar" aria-label="Loading">
      <div className="progress-bar-indeterminate" />
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded-md border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted">
      {children}
    </kbd>
  );
}

/* ── Card ───────────────────────────────────────────────────────────────── */

export function Card({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-border bg-surface shadow-[var(--cw-shadow-sm)]',
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

/* ── Empty state ────────────────────────────────────────────────────────── */

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center px-6 py-14 text-center',
        className,
      )}
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-surface-2 text-accent shadow-[var(--cw-shadow-sm)]">
        {icon}
      </div>
      <h3 className="text-[15px] font-semibold tracking-tight text-text">{title}</h3>
      <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-muted">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* ── File type icon ─────────────────────────────────────────────────────── */

const EXT_STYLES: Record<string, string> = {
  pdf: 'bg-rose-500/10 text-rose-500 dark:text-rose-400',
  docx: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
  md: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  markdown: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  csv: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  txt: 'bg-slate-500/10 text-slate-600 dark:text-slate-300',
};

export function FileTypeIcon({
  fileName,
  size = 'md',
}: {
  fileName: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const ext = getExt(fileName);
  const label = ext ? ext.slice(0, 4).toUpperCase() : 'FILE';
  return (
    <span
      className={cn(
        'flex flex-none items-center justify-center rounded-xl font-mono font-bold tracking-tight',
        EXT_STYLES[ext] ?? 'bg-surface-2 text-muted',
        size === 'sm' && 'h-8 w-8 text-[9px]',
        size === 'md' && 'h-10 w-10 text-[10px]',
        size === 'lg' && 'h-12 w-12 text-xs',
      )}
      aria-hidden="true"
    >
      {label}
    </span>
  );
}
