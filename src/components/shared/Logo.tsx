
import Image from 'next/image';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { PUBLIC_EVENT_CONFIG } from '@/lib/public-event-config';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'circled-icon';
  className?: string;
  href?: string;
}

export function Logo({ size = 'md', variant = 'default', className, href = '/' }: LogoProps) {
  const textSizeClasses = size === 'sm' ? 'text-lg' : size === 'md' ? 'text-xl' : 'text-2xl';
  const markSize = size === 'sm' ? 32 : size === 'md' ? 40 : 48;

  return (
    <Link
      href={href}
      aria-label="HARMUN Tracker"
      className={cn('group flex items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-ring', className)}>
      <span className={cn('shrink-0 rounded-full p-0.5', variant === 'circled-icon' && 'ring-1 ring-border')}>
        <Image src={PUBLIC_EVENT_CONFIG.eventLogoPath} alt="" width={markSize} height={markSize} className="block object-contain" />
      </span>
      <span className={cn('font-semibold text-foreground transition-colors group-hover:text-primary', textSizeClasses, variant === 'default' && 'hidden xs:block')}>
        HARMUN Tracker
      </span>
    </Link>
  );
}
