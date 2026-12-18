import { ZyraLogo } from '@/components/brand/zyra-logo';

export default function Loading() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#FAF9F7] dark:bg-[#141619] p-6">
      <ZyraLogo size="lg" showTagline />
      <div className="h-1 w-32 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
        <div className="h-full w-1/2 animate-pulse rounded-full bg-[#FF6B00]" />
      </div>
    </div>
  );
}

