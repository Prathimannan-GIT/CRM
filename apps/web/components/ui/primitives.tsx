'use client';

import React, { useState } from 'react';
import { X, Inbox, Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}) {
  const variants = {
    primary: 'bg-[#FF6B00] text-[#FAF9F7] hover:bg-[#E05A00] hover:shadow-md shadow-sm',
    secondary: 'bg-[#1C1E22] text-[#FAF9F7] hover:bg-[#2D3138] hover:shadow-md dark:bg-[#FAF9F7] dark:text-[#1C1E22] dark:hover:bg-[#E6E2DC]',
    outline: 'border border-border bg-card text-foreground hover:bg-muted hover:border-[#FF6B00]/60 hover:shadow-sm',
    ghost: 'text-foreground hover:bg-muted hover:text-[#FF6B00]',
    danger: 'bg-[#C2410C] text-[#FAF9F7] hover:bg-[#9A3412] hover:shadow-md',
  };
  const sizes = {
    sm: 'h-8 px-3 text-xs',
    md: 'h-9 px-4 text-sm',
    lg: 'h-11 px-5 text-sm',
  };
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 whitespace-nowrap cursor-pointer',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'flex h-9 w-full rounded-lg border border-input bg-card px-3 py-1.5 text-sm text-foreground shadow-sm transition-all duration-150 hover:border-[#FF6B00]/60 dark:hover:border-[#FF8A2B]/60 hover:shadow placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = 'Input';

export const PasswordInput = React.forwardRef<
  HTMLInputElement,
  Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'>
>(({ className, disabled, ...props }, ref) => {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className={cn('relative', className)}>
      <Input
        ref={ref}
        type={showPassword ? 'text' : 'password'}
        disabled={disabled}
        className="pr-10"
        {...props}
      />
      <button
        type="button"
        onClick={() => setShowPassword((prev) => !prev)}
        disabled={disabled}
        aria-label={showPassword ? 'Hide password' : 'Show password'}
        aria-pressed={showPassword}
        className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:text-foreground disabled:pointer-events-none disabled:opacity-50"
      >
        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
});
PasswordInput.displayName = 'PasswordInput';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'flex min-h-[84px] w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground shadow-sm transition-all duration-150 hover:border-[#FF6B00]/60 dark:hover:border-[#FF8A2B]/60 hover:shadow placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
      className,
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'flex h-9 w-full rounded-lg border border-input bg-card px-3 py-1.5 text-sm text-foreground shadow-sm transition-all duration-150 hover:border-[#FF6B00]/60 dark:hover:border-[#FF8A2B]/60 hover:shadow cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  ),
);
Select.displayName = 'Select';

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-xl border border-border bg-card text-card-foreground shadow-sm transition-all duration-200 hover:border-[#FF6B00]/50 dark:hover:border-[#FF8A2B]/50 hover:shadow-md',
        className,
      )}
      {...props}
    />
  );
}

export function Badge({
  variant = 'neutral',
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  variant?: 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'violet';
}) {
  const styles = {
    neutral: 'bg-[#F3F1EE] text-[#1C1E22] border border-[#E6E2DC] dark:bg-[#212429] dark:text-[#FAF9F7] dark:border-[#2D3138]',
    primary: 'bg-[#FF6B00]/10 text-[#E05A00] border border-[#FF6B00]/25 dark:bg-[#FF6B00]/20 dark:text-[#FF8A2B] dark:border-[#FF6B00]/30',
    violet: 'bg-[#1C1E22] text-[#FAF9F7] border border-[#2D3138] dark:bg-[#FAF9F7] dark:text-[#1C1E22]',
    success: 'bg-[#1C1E22] text-[#FAF9F7] border border-[#1C1E22] dark:bg-[#FAF9F7] dark:text-[#1C1E22]',
    warning: 'bg-[#FFF3E8] text-[#C2410C] border border-[#FF6B00]/30 dark:bg-[#2A1A0E] dark:text-[#FF8A2B] dark:border-[#FF6B00]/30',
    danger: 'bg-[#E05A00] text-[#FAF9F7] border border-[#E05A00]',
    info: 'bg-[#F3F1EE] text-[#1C1E22] border border-[#E6E2DC] dark:bg-[#26292E] dark:text-[#FAF9F7] dark:border-[#2D3138]',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        styles[variant],
        className,
      )}
      {...props}
    />
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'default',
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ReactNode;
  tone?: 'default' | 'success' | 'warning' | 'danger' | 'violet';
}) {
  const toneBorder = {
    default: 'border-border',
    success: 'border-[#1C1E22]/30 dark:border-[#FAF9F7]/25',
    warning: 'border-[#FF6B00]/40 dark:border-[#FF8A2B]/40',
    danger: 'border-[#E05A00]/60 dark:border-[#FF6B00]/60',
    violet: 'border-[#E6E2DC] dark:border-[#2D3138]',
  };
  return (
    <Card className={cn('p-4 sm:p-5', toneBorder[tone])}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground truncate">
            {label}
          </p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground tabular-nums truncate">
            {value}
          </p>
          {hint && <p className="mt-1 text-xs text-muted-foreground truncate">{hint}</p>}
        </div>
        {icon && (
          <div className="rounded-lg bg-[#FFF3E8] dark:bg-[#FF6B00]/15 p-2.5 text-[#FF6B00] dark:text-[#FF8A2B] shrink-0">
            {icon}
          </div>
        )}
      </div>
    </Card>
  );
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  maxWidth = 'max-w-xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
    >
      <div className={cn('w-full rounded-xl border border-border bg-card shadow-xl max-h-[90vh] flex flex-col', maxWidth)}>
        <div className="flex items-start justify-between border-b border-border px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-foreground">{title}</h2>
            {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-lg bg-muted', className)} />;
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <Card className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="rounded-full bg-muted p-3 text-muted-foreground">
        <Inbox className="h-6 w-6" />
      </div>
      <h3 className="mt-3 text-sm font-semibold text-foreground">{title}</h3>
      <p className="mt-1 max-w-md text-xs text-muted-foreground">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </Card>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl truncate">
          {title}
        </h1>
        {subtitle && <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

