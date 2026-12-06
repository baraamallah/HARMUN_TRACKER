import Link from 'next/link';

export type LegalRoute = '/privacy' | '/cookies' | '/terms';

const pages: { href: LegalRoute; label: string }[] = [
  { href: '/privacy', label: 'Privacy notice' },
  { href: '/cookies', label: 'Cookie policy' },
  { href: '/terms', label: 'Terms of use' },
];

export function LegalLinks({ current }: { current?: LegalRoute }) {
  return (
    <nav aria-label="Policies">
      <ul className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-sm sm:gap-x-4">
        {pages.map(({ href, label }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={current === href ? 'page' : undefined}
              className="inline-flex min-h-11 items-center rounded-md px-1.5 text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:bg-accent aria-[current=page]:px-3 aria-[current=page]:font-medium aria-[current=page]:text-accent-foreground"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
