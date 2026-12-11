'use client';

import React from 'react';
import { cn } from '@/lib/utils';

interface ZaraLogoProps {
  collapsed?: boolean;
  darkSurface?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
}

export function ZaraLogo({
  collapsed = false,
  darkSurface = false,
  size = 'md',
  showTagline = false,
  className,
}: ZaraLogoProps) {
  const iconDim = size === 'lg' ? 52 : size === 'sm' ? 30 : 38;

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <img
        src="/brand/zara-logo.jpg"
        alt="Zara CRM Mark"
        aria-label="Zara CRM Mark"
        width={iconDim}
        height={iconDim}
        style={{ width: iconDim, height: iconDim }}
        className={cn(
          'shrink-0 object-cover bg-[#121216] shadow-sm',
          size === 'sm' ? 'rounded-lg' : 'rounded-xl',
          darkSurface
            ? 'ring-1 ring-white/15'
            : 'ring-1 ring-slate-200/90 dark:ring-white/15',
        )}
      />

      {!collapsed && (
        <div className="flex flex-col leading-none text-left">
          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                'font-bold tracking-tight',
                size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-sm' : 'text-base',
                darkSurface ? 'text-white' : 'text-slate-900 dark:text-white',
              )}
            >
              ZARA
            </span>
            <span
              className={cn(
                'rounded px-1.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase',
                'bg-[#4F46E5]/10 text-[#4F46E5] dark:bg-[#7C3AED]/20 dark:text-[#C4B5FD]',
              )}
            >
              CRM
            </span>
          </div>
          {showTagline && (
            <span className="mt-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              One Platform. Every Business. Infinite Possibilities.
            </span>
          )}
        </div>
      )}
    </div>
  );
}

