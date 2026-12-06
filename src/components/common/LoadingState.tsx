import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';

export function LoadingState({
  label = 'Loading workspace data...',
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-lg border border-slate-200 bg-white px-6 py-14 text-center',
        className,
      )}
    >
      <Loader2 className="h-6 w-6 animate-spin text-teal-600" />
      <p className="mt-2.5 text-sm font-medium text-slate-600">{label}</p>
    </div>
  );
}
