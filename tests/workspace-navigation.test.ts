import assert from 'node:assert/strict';
import test from 'node:test';
import { activeWorkspacePath, defaultWorkspacePath, workspaceNavItems } from '../src/lib/workspace-navigation';

test('workspace navigation respects roles and optional admin grants', () => {
  const links = (role: Parameters<typeof workspaceNavItems>[0], grants?: Parameters<typeof workspaceNavItems>[1]) =>
    workspaceNavItems(role, grants).map(item => item.href);

  assert.deepEqual(links(null), []);
  assert.deepEqual(links('user'), []);
  assert.deepEqual(links('security'), ['/checkin', '/staff-checkin']);
  assert.deepEqual(links('session_manager'), ['/in-session', '/session/setup', '/checkin']);
  assert.deepEqual(links('admin'), ['/', '/in-session', '/session/setup', '/staff', '/checkin', '/staff-checkin']);
  assert.ok(links('admin', { canAccessLogs: true }).includes('/log'));
  assert.ok(!links('admin', { canAccessAnalytics: true }).includes('/superior-admin'));
  assert.ok(links('owner').includes('/superior-admin/system-settings'));
});

test('detail routes select their parent link without matching sibling routes', () => {
  assert.equal(activeWorkspacePath('/participants/123'), '/');
  assert.equal(activeWorkspacePath('/staff/123'), '/staff');
  assert.equal(activeWorkspacePath('/staff-checkin'), '/staff-checkin');
  assert.equal(activeWorkspacePath('/session/live'), '/session/setup');
  assert.equal(activeWorkspacePath('/superior-admin/analytics'), '/superior-admin/analytics');
});

test('default workspace path matches each role', () => {
  assert.equal(defaultWorkspacePath('security'), '/checkin');
  assert.equal(defaultWorkspacePath('session_manager'), '/session/live');
  assert.equal(defaultWorkspacePath('admin'), '/');
  assert.equal(defaultWorkspacePath('owner'), '/');
});
