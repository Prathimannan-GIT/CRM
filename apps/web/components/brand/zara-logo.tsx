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
  const iconDim = size === 'lg' ? 48 : size === 'sm' ? 30 : 38;

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        width={iconDim}
        height={iconDim}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="ZYRA CRM Mark"
        className={cn(
          'shrink-0 shadow-sm',
          size === 'sm' ? 'rounded-lg' : 'rounded-xl',
        )}
      >
        <rect width="48" height="48" rx="11" fill="#0A0A0A" />
        <rect x="1" y="1" width="46" height="46" rx="10" stroke="#DC2626" strokeOpacity="0.45" strokeWidth="1.5" />
        <path d="M12 13H36L28.5 21H12V13Z" fill="#FFFFFF" />
        <path d="M36 13L21 35H12L27 13H36Z" fill="#DC2626" />
        <path d="M19.5 27H36V35H12L19.5 27Z" fill="#FFFFFF" />
        <circle cx="38" cy="10" r="2.2" fill="#DC2626" />
      </svg>

      {!collapsed && (
        <div className="flex flex-col leading-none text-left">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'font-black tracking-[0.14em]',
                size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-sm' : 'text-base',
                darkSurface ? 'text-white' : 'text-[#0A0A0A] dark:text-white',
              )}
            >
              ZY<span className="text-[#DC2626]">R</span>A
            </span>
            <span className="rounded bg-[#DC2626] px-1.5 py-0.5 text-[10px] font-bold tracking-[0.16em] uppercase text-white">
              CRM
            </span>
          </div>
          {showTagline && (
            <span className="mt-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              One Platform. Every Business. Infinite Possibilities.
            </span>
          )}
        </div>
      )}
    </div>
  );
}
