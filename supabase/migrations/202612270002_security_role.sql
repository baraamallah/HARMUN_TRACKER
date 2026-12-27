begin;

-- Add dedicated 'security' role for gate/check-in staff (QR scanning & attendance check-in only).
alter type public.account_role add value if not exists 'security';

commit;
