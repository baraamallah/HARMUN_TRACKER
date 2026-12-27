'use client';

import * as React from 'react';
import { Gavel } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CountryFlagProps {
  name: string;
  code?: string;
  isCustom?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASS: Record<NonNullable<CountryFlagProps['size']>, string> = {
  sm: 'h-6 w-6 text-[10px]',
  md: 'h-8 w-8 text-xs',
  lg: 'h-11 w-11 text-sm',
};

export function CountryFlag({
  name,
  code,
  isCustom,
  size = 'md',
  className,
}: CountryFlagProps) {
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    setFailed(false);
  }, [code]);

  if (isCustom || !code || failed) {
    return (
      <span
        className={cn(
          'inline-flex shrink-0 items-center justify-center rounded-full border border-slate-200 bg-gradient-to-br from-[#0c4a63] to-[#259dbe] font-semibold text-white shadow-sm dark:border-slate-700',
          SIZE_CLASS[size],
          className
        )}
        aria-hidden="true"
      >
        {isCustom ? <Gavel className={size === 'sm' ? 'h-3 w-3' : 'h-4 w-4'} /> : name.slice(0, 2).toUpperCase()}
      </span>
    );
  }

  return (
    <img
      src={`https://flagcdn.com/w80/${code.toLowerCase()}.png`}
      alt={`${name} flag`}
      onError={() => setFailed(true)}
      className={cn(
        'shrink-0 rounded-full border border-slate-200 object-cover shadow-sm dark:border-slate-700',
        SIZE_CLASS[size],
        className
      )}
      loading="lazy"
    />
  );
}
