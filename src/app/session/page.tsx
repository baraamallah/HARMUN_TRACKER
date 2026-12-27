import { redirect } from 'next/navigation';

export default function SessionIndexPage() {
  redirect('/session/setup');
}
