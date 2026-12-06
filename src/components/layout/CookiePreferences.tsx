'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Analytics } from '@vercel/analytics/next';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

const cookieName = 'harmun_cookie_consent';
const preferenceChange = 'harmun-cookie-preference-change';
const analyticsEnabled = process.env.NEXT_PUBLIC_ENABLE_VERCEL_ANALYTICS === 'true';
type Choice = 'essential' | 'analytics';

function readChoice(): Choice | null {
  const value = document.cookie.split(';').map(entry => entry.trim()).find(entry => entry.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
  return value === 'essential' || value === 'analytics' ? value : null;
}

export function CookiePreferences({ banner = false }: { banner?: boolean }) {
  const [choice, setChoice] = useState<Choice | null>(null);
  const [ready, setReady] = useState(false);
  const [saveError, setSaveError] = useState(false);

  useEffect(() => {
    const refresh = () => setChoice(readChoice());
    refresh();
    setReady(true);
    window.addEventListener(preferenceChange, refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener(preferenceChange, refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  function save(value: Choice) {
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${cookieName}=${value}; Path=/; Max-Age=15552000; SameSite=Lax${secure}`;
    if (readChoice() !== value) {
      setSaveError(true);
      return;
    }
    if (value === 'essential' && document.querySelector('script[data-sdkn]')) {
      window.location.reload();
      return;
    }
    setSaveError(false);
    setChoice(value);
    window.dispatchEvent(new Event(preferenceChange));
  }

  if (banner && (!ready || choice || !analyticsEnabled)) return null;
  return <section aria-label="Cookie preferences" className={banner
    ? 'fixed inset-x-3 bottom-3 z-40 space-y-3 rounded-xl border bg-card p-4 shadow-xl sm:left-auto sm:max-w-md sm:p-5'
    : 'space-y-3 rounded-xl border bg-muted/40 p-4 sm:p-5'}>
    <h2 className="text-lg font-semibold">Cookie preferences</h2>
    <p aria-live="polite" className="text-sm text-muted-foreground">
      {banner ? 'Essential storage keeps sign-in working. You can allow Vercel Web Analytics for public pages.' : !analyticsEnabled ? 'Optional analytics is disabled on this deployment.' : choice === 'analytics' ? 'Optional analytics allowed.' : 'Optional analytics is off.'}
    </p>
    <div className="flex flex-wrap gap-2">
      <Button disabled={!ready} aria-pressed={ready && choice === 'essential'} variant="outline" type="button" onClick={() => save('essential')}>Reject optional</Button>
      {analyticsEnabled && <Button disabled={!ready} aria-pressed={ready && choice === 'analytics'} type="button" onClick={() => save('analytics')}>Accept analytics</Button>}
    </div>
    {banner && <Link href="/cookies" className="text-sm underline">Cookie policy and settings</Link>}
    {saveError && <p role="alert" className="text-sm text-destructive">Your browser did not save the preference cookie.</p>}
  </section>;
}

export function CookieBanner() {
  const pathname = usePathname();
  return pathname === '/cookies' ? null : <CookiePreferences banner />;
}

export function OptionalAnalytics() {
  const pathname = usePathname();
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    function refresh() { setAllowed(readChoice() === 'analytics'); }
    refresh();
    window.addEventListener('pageshow', refresh);
    window.addEventListener('focus', refresh);
    window.addEventListener(preferenceChange, refresh);
    return () => {
      window.removeEventListener('pageshow', refresh);
      window.removeEventListener('focus', refresh);
      window.removeEventListener(preferenceChange, refresh);
    };
  }, []);

  if (!analyticsEnabled || !allowed || (pathname !== '/public' && pathname !== '/public/about')) return null;
  return <Analytics beforeSend={event => {
    if (readChoice() !== 'analytics' || event.type !== 'pageview') return null;
    const url = new URL(event.url, window.location.origin);
    if (url.pathname !== '/public' && url.pathname !== '/public/about') return null;
    return { ...event, url: url.origin + url.pathname };
  }} />;
}

