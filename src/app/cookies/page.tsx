import type { Metadata } from 'next';
import { LegalPage } from '@/components/layout/LegalPage';
import { CookiePreferences } from '@/components/layout/CookiePreferences';

export const metadata: Metadata = {
  title: 'Cookie policy | HARMUN Tracker',
  description: 'Learn which cookies HARMUN Tracker uses and manage your analytics preference.',
};

export default function CookiesPage() {
  return (
    <LegalPage title="Cookie policy" current="/cookies" summary="See what HARMUN Tracker stores in your browser and choose whether to allow optional analytics.">
      <CookiePreferences />

      <section>
        <h2>Cookies and browser storage</h2>
        <dl className="divide-y overflow-hidden rounded-lg border">
          <div className="space-y-1 p-4">
            <dt className="font-semibold">Sign-in session</dt>
            <dd>Supabase sets first-party authentication cookies with names like <code className="break-all text-sm">sb-…-auth-token</code>. They persist across browser restarts and let Supabase check and refresh the session. The cookie can remain for up to 400 days from when it is written, subject to browser limits. Supabase can expire or revoke the session earlier. Signing out removes the local session.</dd>
          </div>
          <div className="space-y-1 p-4">
            <dt className="font-semibold">Cookie preference</dt>
            <dd>The first-party <code className="break-all text-sm">harmun_cookie_consent</code> cookie remembers your choice for up to 180 days.</dd>
          </div>
          <div className="space-y-1 p-4">
            <dt className="font-semibold">Appearance preference</dt>
            <dd>Your selected theme is stored in browser local storage until you change it or clear site data.</dd>
          </div>
          <div className="space-y-1 p-4">
            <dt className="font-semibold">Device alerts and offline support</dt>
            <dd>When you enable device alerts, HARMUN saves that preference for your account in this browser. You can turn alerts off in Notifications or revoke permission in browser settings. The app stores a static offline page using a service worker.</dd>
          </div>
        </dl>
      </section>

      <section>
        <h2>Optional website analytics</h2>
        <p>When enabled for this deployment, Vercel Web Analytics receives visits to Public Sheets and About pages only after you opt in. It uses no analytics cookies. HARMUN strips query strings and fragments from page URLs before sending them.</p>
        <p>Vercel uses page events and request information such as browser, device type, and approximate region to produce aggregate traffic statistics. Choose <strong>Reject optional</strong> here at any time to stop future analytics in this browser. Your choice leaves sign-in and attendance available.</p>
        <p>Clear stored cookies, preferences, and the offline page through your browser’s site data settings. Blocking session cookies may prevent staff from signing in.</p>
        <p><a href="https://vercel.com/docs/analytics/privacy-policy">Vercel Web Analytics privacy information</a></p>
      </section>
    </LegalPage>
  );
}
