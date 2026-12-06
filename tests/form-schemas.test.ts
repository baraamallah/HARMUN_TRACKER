import assert from 'node:assert/strict';
import test from 'node:test';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  participantFormSchema,
  staffMemberFormSchema,
  profileFormSchema,
  addAdminSchema,
} from '../src/lib/form-schemas';

const participant = { name: 'Test Delegate', school: 'Test School', committee: 'UNSC' };

test('participant form accepts empty optional contact fields and applies defaults', () => {
  const data = participantFormSchema.parse({ ...participant, email: '', imageUrl: '' });
  assert.equal(data.id, '');
  assert.equal(data.country, '');
  assert.equal(data.notes, '');
  assert.equal(data.email, '');
});

test('participant form rejects unsafe IDs, invalid email, and oversized notes', () => {
  for (const fields of [{ id: '../unsafe' }, { email: 'invalid' }, { notes: 'x'.repeat(1001) }]) {
    assert.equal(participantFormSchema.safeParse({ ...participant, ...fields }).success, false);
  }
});

test('staff form preserves defaults and required fields', () => {
  const data = staffMemberFormSchema.parse({ name: 'Test Staff', role: 'Chair', imageUrl: '' });
  assert.equal(data.department, '');
  assert.equal(data.team, '');
  assert.equal(data.contactInfo, '');
  assert.equal(staffMemberFormSchema.safeParse({ name: 'Test Staff', role: '' }).success, false);
});

test('profile form accepts an empty image URL and rejects invalid URLs', () => {
  assert.equal(profileFormSchema.safeParse({ displayName: 'Admin', imageUrl: '' }).success, true);
  assert.equal(profileFormSchema.safeParse({ displayName: 'Admin', imageUrl: 'invalid' }).success, false);
});

test('new admins default to disabled permissions, including with an omitted permissions object', () => {
  const base = { email: 'admin@example.com', authUid: 'test-user' };
  for (const input of [base, { ...base, permissions: {} }]) {
    const data = addAdminSchema.parse(input);
    assert.equal(data.role, 'admin');
    assert.equal(Object.keys(data.permissions).length, 12);
    assert.ok(Object.values(data.permissions).every(value => value === false));
  }
  const data = addAdminSchema.parse({ ...base, permissions: { canEditParticipants: true } });
  assert.equal(data.permissions.canEditParticipants, true);
  assert.equal(data.permissions.canDeleteParticipants, false);
});

test('form resolver returns parsed defaults and field validation errors', async () => {
  const resolve = zodResolver(participantFormSchema);
  const options = { fields: {}, shouldUseNativeValidation: false };
  const valid = await resolve(participant, {}, options);
  assert.deepEqual(valid.errors, {});
  assert.equal(valid.values.id, '');
  const invalid = await resolve({ ...participant, name: 'A', email: 'invalid' }, {}, options);
  assert.ok(invalid.errors.name?.message);
  assert.ok(invalid.errors.email?.message);
});
