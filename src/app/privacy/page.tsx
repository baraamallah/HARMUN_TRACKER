import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage } from '@/components/layout/LegalPage';

export const metadata: Metadata = {
  title: 'Privacy notice | HARMUN Tracker',
  description: 'How HARMUN Tracker uses conference records, who can see them, and how to make a privacy request.',
};

export default function PrivacyPage() {
  const operator = process.env.HARMUN_PRIVACY_OPERATOR_NAME?.trim() || 'The HARMUN conference team';
  const address = process.env.HARMUN_PRIVACY_OPERATOR_ADDRESS?.trim();
  const contact = process.env.HARMUN_PRIVACY_CONTACT_EMAIL?.trim() || 'info@harmun.org';
  const retention = [
    ['Participant and staff rosters', process.env.HARMUN_PRIVACY_ROSTER_RETENTION],
    ['Attendance and check-in history', process.env.HARMUN_PRIVACY_ATTENDANCE_RETENTION],
    ['Activity and audit logs', process.env.HARMUN_PRIVACY_AUDIT_RETENTION],
    ['Exports and backups', process.env.HARMUN_PRIVACY_COPY_RETENTION],
  ].flatMap(([label, value]) => value?.trim() ? [{ label, value: value.trim() }] : []);

  return (
    <LegalPage title="Privacy notice" current="/privacy" summary="Learn how HARMUN Tracker handles conference records and how to request access, a correction, or other help with your data.">
      <section>
        <h2>Who manages your data</h2>
        <p>{operator} manages the conference records used for check-in, attendance, committee coordination, and staffing.</p>
        {address && <p>Postal address: {address}</p>}
        <p>For privacy questions or requests, email <a className="break-all" href={`mailto:${contact}`}>{contact}</a>.</p>
      </section>

      <section>
        <h2>What we collect and why</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>Conference rosters.</strong> Organizers may collect names, schools, assigned countries and committees, contact details, class or grade, staff roles and teams, profile images, record IDs, and operational notes to manage participation and staffing.</li>
          <li><strong>Attendance and check-in.</strong> The tracker records attendance, check-in times, and status changes to coordinate sessions and keep attendance records.</li>
          <li><strong>Staff access.</strong> Staff accounts use an email address, a password handled by Supabase Auth, and an assigned role. Workspace profiles may include a display name, avatar, and notification preferences. Activity logs support security and administration.</li>
        </ul>
        <p>Public pages can be viewed without signing in. A staff account is required to use the staff workspace. A record ID or QR code is needed to look up an individual record for check-in.</p>
      </section>

      <section>
        <h2>Who can see the information</h2>
        <p>Authorized conference staff can access records according to their assigned role. Public Sheets show attendance totals by default. If the operator explicitly enables named publication, public visitors can see participant names, schools, assigned countries, committees, and attendance statuses.</p>
        <p>Supabase provides database and authentication services. The hosting provider processes web requests. The <Link href="/cookies">Cookie policy</Link> explains when optional analytics is used.</p>
      </section>

      <section>
        <h2>Error reports and device alerts</h2>
        <p>The error console keeps a short list of error categories, times, and connection status in the current tab. It sends a report only when you share it through your email or WhatsApp. Those services handle the message under their own privacy terms.</p>
        <p>Device notifications are optional. Operating system pop-ups can show a generic workspace alert, and permitted staff can open the notification center to see the details.</p>
      </section>

      {retention.length > 0 && (
        <section>
          <h2>How long we retain information</h2>
          <dl className="divide-y rounded-lg border">
            {retention.map(({ label, value }) => (
              <div key={label} className="grid gap-x-4 gap-y-1 p-3 sm:grid-cols-2">
                <dt className="font-medium">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section>
        <h2>Your rights under Lebanese law</h2>
        <p>Subject to Law No. 81 of 10 October 2018, you may ask whether we process your data, request access or a copy, ask us to correct, update, or erase records where the law provides for it, and object to processing on legitimate grounds.</p>
        <p>Email <a className="break-all" href={`mailto:${contact}`}>{contact}</a> with the conference and record you mean. We may need to verify your identity before sharing information. Keep your password and QR code out of your message.</p>
        <p><a href="https://nhrclb.org/archives/8228">Read Lebanon's Law No. 81 on Electronic Transactions and Personal Data</a></p>
      </section>
    </LegalPage>
  );
}
