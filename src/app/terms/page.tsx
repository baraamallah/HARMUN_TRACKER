import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage } from '@/components/layout/LegalPage';

export const metadata: Metadata = {
  title: 'Terms of use | HARMUN Tracker',
  description: 'Rules for using HARMUN Tracker, staff accounts, and public attendance information.',
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use" current="/terms" summary="These terms cover use of HARMUN Tracker for conference check-in, attendance, committee coordination, and administration.">
      <section>
        <h2>Authorized access</h2>
        <p>Use only the staff account assigned to you and keep your credentials and individual QR codes private. Manage records within your assigned role and enter information accurately. Report unauthorized access, lost credentials, or inaccurate attendance to <a href="mailto:info@harmun.org">info@harmun.org</a>.</p>
      </section>

      <section>
        <h2>Conference information</h2>
        <p>Use attendance information for conference operations. Do not scrape, republish, or compile personal information from HARMUN Tracker, use it to contact or profile participants, or interfere with the service.</p>
        <p>Handle any authorized exports as conference records. Share them only with people who need them for their assigned duties.</p>
      </section>

      <section>
        <h2>Privacy and governing law</h2>
        <p>The <Link href="/privacy">Privacy notice</Link> explains how conference records are handled and how to exercise your rights. The <Link href="/cookies">Cookie policy</Link> explains browser storage and how to change your analytics preference.</p>
        <p>Lebanese law governs these terms, including Law No. 81 of 2018 on Electronic Transactions and Personal Data where applicable. Mandatory rights under applicable law continue to apply.</p>
      </section>
    </LegalPage>
  );
}
