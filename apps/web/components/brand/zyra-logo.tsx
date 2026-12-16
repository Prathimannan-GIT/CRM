'use client';

import React from 'react';
import { cn } from '@/lib/utils';

interface ZyraLogoProps {
  collapsed?: boolean;
  darkSurface?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
}

export function ZyraLogo({
  collapsed = false,
  darkSurface = false,
  size = 'md',
  showTagline = false,
  className,
}: ZyraLogoProps) {
  const iconDim = size === 'lg' ? 48 : size === 'sm' ? 30 : 38;

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <img
        src="/brand/zyra-logo.jpg"
        alt="ZYRA CRM Mark"
        aria-label="ZYRA CRM Mark"
        width={iconDim}
        height={iconDim}
        style={{ width: iconDim, height: iconDim }}
        className={cn(
          'shrink-0 object-cover shadow-sm border border-[#DC2626]/30 bg-[#0A0A0A]',
          size === 'sm' ? 'rounded-lg' : 'rounded-xl',
        )}
      />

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
