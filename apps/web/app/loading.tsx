import { ZaraLogo } from '@/components/brand/zara-logo';

export default function Loading() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-white dark:bg-[#0A0A0A] p-6">
      <ZaraLogo size="lg" showTagline />
      <div className="h-1 w-32 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
        <div className="h-full w-1/2 animate-pulse rounded-full bg-[#DC2626]" />
      </div>
    </div>
  );
}

