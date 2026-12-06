import { cn } from '@/utils/cn';

export interface BrandLogoProps {
  compact?: boolean;
  theme?: 'light' | 'dark';
  className?: string;
}

export function BrandLogo({ compact = false, theme = 'light', className }: BrandLogoProps) {
  const isDark = theme === 'dark';

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 border border-slate-800 shadow-2xs">
        <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none">
          <path
            d="M4.5 7.75L12 3.5L19.5 7.75V16.25L12 20.5L4.5 16.25V7.75Z"
            stroke="#14B8A6"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M4.5 7.75L12 12L19.5 7.75"
            stroke="#14B8A6"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M12 12V20.5" stroke="#14B8A6" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
      {!compact && (
        <div className="leading-none">
          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                'text-sm font-semibold tracking-tight',
                isDark ? 'text-white' : 'text-slate-900',
              )}
            >
              CargoFlow
            </span>
            <span className="rounded bg-teal-600/15 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-teal-600">
              AI
            </span>
          </div>
          <p
            className={cn(
              'mt-0.5 text-[11px]',
              isDark ? 'text-slate-400' : 'text-slate-500',
            )}
          >
            Freight Operations
          </p>
        </div>
      )}
    </div>
  );
}
