'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { ChevronRight, Info, Menu, User } from 'lucide-react';
import { activeWorkspacePath, workspaceNavItems } from '@/lib/workspace-navigation';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/shared/Logo';
import { ThemeToggleButton } from '@/components/shared/theme-toggle-button';
import type { UserRole } from '@/types';
import { useAuth } from '@/hooks/use-auth';
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { WorkspaceNavLinks, type WorkspaceNavTabItem } from './WorkspaceNavLinks';
import { WorkspaceSearchDialog } from './WorkspaceSearchDialog';
import { WorkspaceNotifications } from './WorkspaceNotifications';
import { AccountMenu } from './AccountMenu';

function getContextualPage(pathname: string): WorkspaceNavTabItem | null {
  if (pathname === '/superior-admin/profile') {
    return { href: pathname, label: 'My profile', icon: User, group: 'Administration' };
  }
  if (pathname === '/about') {
    return { href: pathname, label: 'About', icon: Info, group: 'Conference' };
  }
  return null;
}

function getFallbackLabel(pathname: string): string {
  if (pathname === '/superior-admin/profile') return 'My profile';
  if (pathname === '/about') return 'About';
  return 'Workspace';
}

export function TopNavbar() {
  const pathname = usePathname();
  const { loggedInUser, userAppRole, adminUser, permissions, authSessionLoading } = useAuth();

  const canSearchRecords = userAppRole === 'owner' || userAppRole === 'admin';

  const navItemsToRender = workspaceNavItems(userAppRole, permissions);
  const contextualPage = getContextualPage(pathname);
  const tabItems: WorkspaceNavTabItem[] = contextualPage && navItemsToRender.length > 0
    ? [...navItemsToRender, contextualPage]
    : navItemsToRender;

  const activePath = activeWorkspacePath(pathname);
  const currentItem = tabItems.find(item => item.href === activePath);
  const currentLabel = currentItem?.label ?? getFallbackLabel(pathname);

  return (
    <>
      <aside className="app-navigation glass-surface hidden lg:block">
        <div className="mb-5 flex h-14 items-center border-b px-3">
          <Logo size="sm" href={userAppRole === 'session_manager' ? '/in-session' : '/'} />
        </div>
        <WorkspaceNavLinks
          hasNavItems={navItemsToRender.length > 0}
          tabItems={tabItems}
          activePath={activePath}
          pathname={pathname}
          currentHref={currentItem?.href ?? ''}
        />
      </aside>
      <header className="app-topbar glass-surface sticky top-0 z-30 flex min-h-14 min-w-0 items-center justify-between gap-2 border-b bg-background px-2 sm:px-6">
        <div className="flex min-w-0 items-center gap-1 sm:gap-3">
          <MobileWorkspaceNavigation
            key={pathname}
            hasNavItems={navItemsToRender.length > 0}
            tabItems={tabItems}
            activePath={activePath}
            pathname={pathname}
            currentHref={currentItem?.href ?? ''}
          />
          {currentItem && currentItem.group !== currentLabel && (
            <span className="hidden items-center gap-2 whitespace-nowrap text-sm text-muted-foreground lg:flex">
              {currentItem.group}
              <ChevronRight className="size-3.5" aria-hidden="true" />
            </span>
          )}
          <span className="min-w-0 py-2 text-sm font-medium [overflow-wrap:anywhere]" title={currentLabel}>
            {currentLabel}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-0.5 sm:gap-2">
          <WorkspaceSearchDialog
            navItems={navItemsToRender}
            canSearchRecords={canSearchRecords}
            hasAdminProfile={Boolean(adminUser)}
          />
          <ThemeToggleButton />
          <NavbarNotifications
            userId={loggedInUser?.id}
            role={userAppRole}
            permissions={permissions}
            preferences={adminUser?.notificationPreferences}
            loading={authSessionLoading}
          />
          <AccountMenu
            pathname={pathname}
            authSessionLoading={authSessionLoading}
            loggedInUser={loggedInUser}
            adminUser={adminUser}
            userAppRole={userAppRole}
          />
        </div>
      </header>
    </>
  );
}

function MobileWorkspaceNavigation({ hasNavItems, tabItems, activePath, pathname, currentHref }: {
  hasNavItems: boolean;
  tabItems: WorkspaceNavTabItem[];
  activePath: string;
  pathname: string;
  currentHref: string;
}) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const closeMobileMenu = React.useCallback(() => setIsMobileMenuOpen(false), []);

  React.useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const closeOnDesktop = () => { if (desktop.matches) closeMobileMenu(); };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, [closeMobileMenu]);

  return (
    <div className="lg:hidden">
      <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="size-10" aria-label="Open workspace navigation">
            <Menu className="size-5" />
          </Button>
        </SheetTrigger>
        <SheetContent
          side="left"
          className="w-[min(86vw,320px)] overflow-y-auto glass-surface transition-transform data-[state=open]:duration-200 data-[state=closed]:duration-200"
        >
          <SheetTitle>HARMUN Tracker</SheetTitle>
          <SheetDescription className="sr-only">Choose a workspace page</SheetDescription>
          <div className="mt-6">
            <WorkspaceNavLinks
              hasNavItems={hasNavItems}
              tabItems={tabItems}
              activePath={activePath}
              pathname={pathname}
              currentHref={currentHref}
              onNavigate={closeMobileMenu}
            />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function NavbarNotifications({ userId, role, permissions, preferences, loading }: {
  userId?: string;
  role: UserRole | null;
  permissions: React.ComponentProps<typeof WorkspaceNotifications>['permissions'];
  preferences: React.ComponentProps<typeof WorkspaceNotifications>['notificationPreferences'];
  loading: boolean;
}) {
  if (loading || !userId || !role) return null;

  const allowed = role === 'owner' ||
    ((role === 'admin' || role === 'session_manager') && permissions?.canReceiveNotifications === true);
  if (!allowed) return null;

  return (
    <WorkspaceNotifications
      userId={userId}
      userRole={role}
      permissions={permissions}
      notificationPreferences={preferences}
    />
  );
}
