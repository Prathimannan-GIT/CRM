import { ZaraLogo } from '@/components/brand/zara-logo';

export default function Loading() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#F8FAFC] dark:bg-slate-950 p-6">
      <ZaraLogo size="lg" showTagline />
      <div className="h-1 w-32 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div className="h-full w-1/2 animate-pulse rounded-full bg-[#4F46E5]" />
      </div>
    </div>
  );
}

