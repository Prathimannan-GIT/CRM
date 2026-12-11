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
  const iconDim = size === 'lg' ? 40 : size === 'sm' ? 28 : 34;

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        width={iconDim}
        height={iconDim}
        viewBox="0 0 64 64"
        fill="none"
        aria-label="Zara CRM Mark"
        className="shrink-0"
      >
        <rect width="64" height="64" rx="14" fill={darkSurface ? '#1E293B' : '#111827'} />
        <path
          d="M17 19H47L21 45H47"
          stroke="#7C3AED"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M17 19H35" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
        <circle cx="47" cy="19" r="3.5" fill="#4F46E5" />
      </svg>

      {!collapsed && (
        <div className="flex flex-col leading-none">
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

