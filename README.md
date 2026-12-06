# HARMUN Tracker

HARMUN Tracker is a Next.js conference workspace backed by Supabase Auth, Postgres, and Realtime. The workspace covers attendance, committee sessions, staff, check-in, and administration. Anyone can open the read-only Public Sheets at `/public`.

## Local setup

1. Install Node.js 22 or later and npm. From the project root run `npm ci`.
2. In a new Supabase project, open **SQL Editor** and run the [base schema](supabase/migrations/202612040001_harmun_tracker.sql), followed by the [public roll-call privacy migration](supabase/migrations/202612050001_public_roll_call_privacy.sql). Apply the privacy migration once on existing projects too, before deploying the updated frontend. These migrations create the permissions, functions, and Realtime publication entries. The roster starts empty.
3. Copy [.env.example](.env.example) to `.env.local`. In Supabase, open **Connect** and copy the Project URL and publishable key into the two variables.

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_…
   ```

4. In **Authentication → Users**, create the first owner's email/password account and confirm its email. Copy the user's UUID. In SQL Editor, replace `00000000-0000-0000-0000-000000000000` with that UUID and run the block below.

   ```sql
   do $$
   declare
     owner_id uuid := '00000000-0000-0000-0000-000000000000';
     owner_email text;
   begin
     select email into strict owner_email from auth.users where id = owner_id;
     insert into public.account_profiles (id, email, display_name)
     values (owner_id, owner_email, 'Conference Owner')
     on conflict (id) do update set email = excluded.email;

     insert into public.account_roles (account_id, role)
     values (owner_id, 'owner')
     on conflict (account_id) do update set role = excluded.role;

     delete from public.committee_assignments where account_id = owner_id;
   end $$;
   ```

5. If you want a sample roster in a demo project, run [demo.sql](supabase/demo.sql) after the migration. It creates fictional attendees, committees, schools, and staff teams. Create actual sign-in accounts in Supabase Auth.
6. Run `npm run dev`, then open [the login page](http://localhost:3000/auth/login) and sign in. To open the app on your phone, connect both devices to the same Wi-Fi network, run `npm run qr` in a second terminal, and scan the code. If the dev server uses a different port, set `PORT` to that port before running `npm run qr`. Generate any check-in QR codes from the app's LAN address.

Supabase handles the email/password session and refreshes its cookies through Next.js middleware. The browser uses the publishable key. Keep any Supabase secret or service-role key out of browser variables and source files. For the Supabase project used with this app, disable public account signup if accounts are provisioned only by conference administrators. [Supabase session setup](https://supabase.com/docs/guides/auth/server-side/creating-a-client)

## Accounts and attendance

To create staff accounts from **Administration → Administrators**, set `SUPABASE_SECRET_KEY` in the server environment and restart or redeploy the app. Open **Create account**, enter the staff email and an initial password, then review the role and permissions. The account can sign in immediately after creation. The app sends no setup email. Keep the secret key in server environment variables and share staff passwords privately.

- **Owner** can manage directories, roles, settings, and the conference day. To grant access, create the person's account in Supabase Auth, then open **Administration → Administrators**. Supply the email and user ID shown in Auth, select the role, and save. The role form verifies that the email and UUID belong to the same account.
- **Administrator** can view the private rosters and record attendance. The owner grants additional roster editing, import, deletion, and navigation permissions through the role form.
- **Session manager** can open their assigned committee session and use participant QR or manual check-in for that committee. A committee is required when assigning the role. The database checks the assignment on reads and in the attendance transaction. An Auth account without a workspace role can sign in and sees a workspace access message.
- **Public Sheets** uses a dedicated projection with an opaque ID, day, delegate name, school, committee, country, and status. Contacts, notes, profile photos, exact check-in times, private QR IDs, and staff records stay in the workspace. Choosing Day 1 or Day 2 shows the status saved for that day.

Participant and staff QR codes open their check-in pages. Choose **Check in** to record the current day's first timestamp. Repeat check-ins preserve that timestamp and the current status. Staff and participant status controls can update the roll sheet independently of a QR check-in. Resetting participant attendance clears that day's status, attendance flag, and check-in time. The event history keeps a record of the changes. Switching days archives the outgoing statuses and displays the saved attendance for the selected day. A new roster entry starts with the configured default for the active day and Absent or Off Duty for the other day.

Use **My profile** to set your restroom alert preference. The conference owner can change the overdue threshold in **Settings**.

Use the roster **Import & export** actions for CSV import and CSV or Excel download. Start with the [participant template](public/participants_template.csv) or [staff template](public/staff_template.csv). An import skips existing IDs and can add the directories detected in the file. Edits to contact or profile details leave attendance intact.

## Installation, device alerts, and analytics

- On a production build over HTTPS or localhost, open HARMUN and use your browser’s install or Add to Home Screen option. Once the worker installs, an offline navigation shows the recovery page. Attendance records and session responses are fetched from the network.
- In the workspace, select **Actions → Enable device alerts** or open **Notifications** and select **Enable pop-ups**. Device alerts require browser permission and a connected workspace tab or app window on HTTPS or localhost. Mobile support depends on the browser and installation mode. Notification text on the lock screen omits participant details.
- For Vercel Web Analytics, enable Web Analytics in the Vercel project, set `NEXT_PUBLIC_ENABLE_VERCEL_ANALYTICS=true`, and redeploy. Test rejection in a fresh browser profile and withdrawal on `/cookies`. Only opted-in page views for Public Sheets and its About page are eligible for collection.

## Verification

```sh
npm test
npm run typecheck
npm run build
```

Use a disposable Supabase project and the demo seed for these acceptance checks.

| Check | Expected result |
| --- | --- |
| Sign in as the owner, reload, and open a private URL in a fresh browser profile | The owner session survives reload. The fresh profile is redirected to sign-in and then returns to the original URL. |
| Assign a DISEC session manager, then sign in as that account | The committee view is fixed to DISEC. `/checkin?id=demo-leila` works. `/checkin?id=demo-nour` reveals no private record. Staff, administrator tools, and resets are unavailable. |
| Submit overlapping check-ins for the same delegate from two browsers | The first Day 1 timestamp remains unchanged, and only one check-in history entry is added for that attendance period. |
| Submit a bulk status update for a committee | All selected delegates update together. A request containing an unauthorized or missing participant leaves every row unchanged. |
| Check in a delegate on Day 1, switch to Day 2, check them in, and return to Day 1 | The two timestamps and statuses stay independent. The switch archives both participant and staff statuses for the outgoing day. The public board follows switches in Current day mode. |
| Open the public board in a second browser and change attendance | The new status appears without a reload. Disconnect that browser, change a status, then reconnect. The board catches up and the school, committee, country, status, and day filters still work. |
| Try the responsive shell, rosters, profiles, settings, and public board at 390 px and desktop widths | Navigation, filters, QR controls, and dialogs remain usable. Wide tables scroll inside their own region. |
| Import a CSV and export the filtered roster as CSV and Excel | Directory additions and inserts succeed together. Both exports contain the filtered rows. Existing IDs remain intact. |

For a repeatable database check, run [attendance-and-access.sql](supabase/tests/attendance-and-access.sql) in SQL Editor on a fresh project after applying the migration and before loading demo data. It provisions temporary test rows and rolls them back.

## Retired Firebase credentials

The old Firebase service-account file was removed from the working tree. Earlier copies remain in Git history. Revoke or rotate any still-active key for that service account in Google Cloud.
