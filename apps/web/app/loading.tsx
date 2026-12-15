import { ZaraLogo } from '@/components/brand/zara-logo';

export default function Loading() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#FAF8F5] dark:bg-stone-950 p-6">
      <ZaraLogo size="lg" showTagline />
      <div className="h-1 w-32 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
        <div className="h-full w-1/2 animate-pulse rounded-full bg-[#B45309]" />
      </div>
    </div>
  );
}

