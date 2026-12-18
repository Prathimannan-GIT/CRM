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
  const iconDim = size === 'lg' ? 44 : size === 'sm' ? 32 : 38;

  if (collapsed) {
    return (
      <div className={cn('inline-flex items-center select-none', className)}>
        <img
          src="/brand/zyra-mark.jpg"
          alt="ZYRA CRM Mark"
          aria-label="ZYRA CRM Mark"
          width={iconDim}
          height={iconDim}
          style={{ width: iconDim, height: iconDim }}
          className={cn(
            'shrink-0 object-contain bg-white p-0.5 shadow-sm border border-neutral-200/80 dark:border-neutral-700/60',
            size === 'sm' ? 'rounded-lg' : 'rounded-xl',
          )}
        />
      </div>
    );
  }

  return (
    <div className={cn('inline-flex flex-col items-start select-none', className)}>
      <div
        className={cn(
          'inline-flex items-center gap-1.5 bg-white',
          size === 'sm' ? 'rounded-lg px-2 py-1' : 'rounded-xl px-2.5 py-1',
          darkSurface
            ? 'shadow-sm'
            : 'dark:border dark:border-neutral-800 dark:shadow-sm',
        )}
      >
        <img
          src="/brand/zyra-logo.jpg"
          alt="Zyra"
          aria-label="ZYRA CRM Mark"
          className={cn(
            'shrink-0 object-contain w-auto',
            size === 'lg' ? 'h-9' : size === 'sm' ? 'h-6' : 'h-7',
          )}
        />
        <span
          className={cn(
            'font-extrabold tracking-[0.12em] uppercase leading-none text-[#FF6B00]',
            size === 'lg' ? 'text-base' : size === 'sm' ? 'text-[11px]' : 'text-xs',
          )}
        >
          CRM
        </span>
      </div>
      {showTagline && (
        <span className="mt-1.5 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
          One Platform. Every Business. Infinite Possibilities.
        </span>
      )}
    </div>
  );
}
