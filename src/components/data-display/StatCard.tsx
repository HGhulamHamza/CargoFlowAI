import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface StatCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: ReactNode;
  tone?: 'default' | 'teal' | 'warning' | 'danger' | 'success';
  onClick?: () => void;
}

const ICON_TONE_CLASSES: Record<NonNullable<StatCardProps['tone']>, string> = {
  default: 'bg-slate-100 text-slate-600',
  teal: 'bg-teal-50 text-teal-700',
  warning: 'bg-amber-50 text-amber-700',
  danger: 'bg-red-50 text-red-600',
  success: 'bg-emerald-50 text-emerald-700',
};

export function StatCard({
  label,
  value,
  sublabel,
  icon,
  tone = 'default',
  onClick,
}: StatCardProps) {
  const Wrapper = onClick ? 'button' : 'div';
  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'flex w-full items-start justify-between rounded-lg border border-slate-200 bg-white p-4 text-left shadow-2xs',
        onClick && 'cursor-pointer transition-colors hover:border-slate-300 hover:bg-slate-50/40',
      )}
    >
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
          {value}
        </p>
        {sublabel && <p className="mt-1 text-xs text-slate-500">{sublabel}</p>}
      </div>
      <div
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-md',
          ICON_TONE_CLASSES[tone],
        )}
      >
        {icon}
      </div>
    </Wrapper>
  );
}
