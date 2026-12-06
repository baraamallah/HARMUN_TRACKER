import { Facebook, Instagram, Mail, Twitter } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { LegalLinks } from '@/components/layout/LegalLinks';
import { PUBLIC_EVENT_CONFIG } from '@/lib/public-event-config';

const socialLinks = [
  { label: 'Instagram', icon: Instagram, href: 'https://www.instagram.com/rhhs.un.society' },
  { label: 'Facebook', icon: Facebook, href: 'https://www.facebook.com/RaficHaririHighSchool' },
  { label: 'X', icon: Twitter, href: 'https://x.com/RHHS_Saida' },
];

const conferenceLogos = [
  { src: PUBLIC_EVENT_CONFIG.eventLogoPath, label: 'HARMUN', background: 'bg-transparent' },
  { src: '/images/RHHS.png', label: 'Rafic Hariri High School', background: 'bg-white' },
  { src: '/images/RHTI.png', label: 'RHTI', background: 'bg-white' },
];

const linkClass = 'inline-flex min-h-11 items-center gap-2 rounded-md text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export function Footer() {
  return (
    <footer className="app-footer mt-8 border-t bg-card">
      <div className="mx-auto max-w-[1536px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center gap-5 py-7 lg:flex-row lg:justify-between">
          <div className="text-center lg:text-left">
            <Link href="/public" className="rounded-sm text-xl font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-ring">HARMUN Tracker</Link>
            <p className="mt-1 text-sm text-muted-foreground">Conference attendance and check-in</p>
          </div>
          <ul className="flex items-center divide-x overflow-hidden rounded-lg border" aria-label="Conference and partner logos">
            {conferenceLogos.map(({ src, label, background }) => (
              <li key={src} className={`flex h-16 w-20 items-center justify-center p-2 sm:h-[4.5rem] sm:w-24 ${background}`}>
                <Image src={src} alt={label} width={96} height={72} className="h-full w-full object-contain" />
              </li>
            ))}
          </ul>
          <nav aria-label="Footer navigation">
            <ul className="flex flex-wrap justify-center gap-x-4 sm:gap-x-6">
              <li><Link className={linkClass} href="/public">Public Sheets</Link></li>
              <li><Link className={linkClass} href="/public/about">About HARMUN</Link></li>
              <li><a className={linkClass} href="mailto:info@harmun.org"><Mail className="size-4 shrink-0" aria-hidden="true" /> Contact</a></li>
            </ul>
          </nav>
        </div>

        <div className="flex flex-col items-center gap-1 border-t py-3 lg:flex-row lg:flex-wrap lg:justify-between lg:gap-x-4">
          <p className="order-last text-center text-xs text-muted-foreground lg:order-first">&copy; {new Date().getFullYear()} HARMUN Tracker</p>
          <LegalLinks />
          <ul className="flex items-center gap-1" aria-label="Social links">
            {socialLinks.map(({ label, href, icon: Icon }) => (
              <li key={href}>
                <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
                  className="grid size-11 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <Icon className="size-4" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
