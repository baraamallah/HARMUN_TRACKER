'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ChevronRight,
  ChevronsUpDown,
  Eye,
  Info,
  LayoutDashboard,
  User,
} from 'lucide-react';
import { activeWorkspacePath, workspaceNavItems } from '@/lib/workspace-navigation';
import { Logo } from '@/components/shared/Logo';
import { ThemeToggleButton } from '@/components/shared/theme-toggle-button';
import type { UserRole } from '@/types';
import { useAuth } from '@/hooks/use-auth';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar';
import type { WorkspaceNavTabItem } from './WorkspaceNavLinks';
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

function formatRoleLabel(role: UserRole | null): string {
  if (role === 'owner') return 'Owner';
  if (role === 'admin') return 'Admin';
  if (role === 'session_manager') return 'Session Manager';
  return 'Member';
}

function groupNavItems(items: WorkspaceNavTabItem[]): Array<[string, WorkspaceNavTabItem[]]> {
  const groups = new Map<string, WorkspaceNavTabItem[]>();
  for (const item of items) {
    const existing = groups.get(item.group) ?? [];
    existing.push(item);
    groups.set(item.group, existing);
  }
  return Array.from(groups.entries());
}

function SidebarNavContent({
  tabItems,
  activePath,
  pathname,
  userAppRole,
}: {
  tabItems: WorkspaceNavTabItem[];
  activePath: string;
  pathname: string;
  userAppRole: UserRole | null;
}) {
  const { setOpenMobile, isMobile } = useSidebar();
  const grouped = React.useMemo(() => groupNavItems(tabItems), [tabItems]);
  const homeHref = userAppRole === 'session_manager' ? '/in-session' : '/';

  const closeMobileIfNeeded = () => {
    if (isMobile) setOpenMobile(false);
  };

  return (
    <Sidebar collapsible="icon" className="border-r">
      <SidebarHeader className="border-b px-2 py-2.5">
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                  tooltip="HARMUN Workspace"
                >
                  <div className="flex aspect-square size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <LayoutDashboard className="size-4" aria-hidden="true" />
                  </div>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-semibold">HARMUN Tracker</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {formatRoleLabel(userAppRole)} workspace
                    </span>
                  </div>
                  <ChevronsUpDown className="ml-auto size-4 shrink-0 opacity-60" aria-hidden="true" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-xl"
                align="start"
                sideOffset={6}
              >
                <DropdownMenuLabel className="text-xs text-muted-foreground">
                  Switch workspace
                </DropdownMenuLabel>
                <DropdownMenuItem asChild onSelect={closeMobileIfNeeded}>
                  <Link href={homeHref} className="gap-2">
                    <LayoutDashboard className="size-4" aria-hidden="true" />
                    <span>Staff Workspace</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild onSelect={closeMobileIfNeeded}>
                  <Link href="/public" className="gap-2">
                    <Eye className="size-4" aria-hidden="true" />
                    <span>Public Sheets</span>
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        {grouped.map(([groupLabel, items]) => (
          <SidebarGroup key={groupLabel}>
            <SidebarGroupLabel>{groupLabel}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {items.map(({ href, label, icon: Icon }) => {
                  const isActive = activePath === href;
                  return (
                    <SidebarMenuItem key={href}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        tooltip={label}
                      >
                        <Link
                          href={href}
                          aria-controls={isActive ? 'main-content' : undefined}
                          aria-current={isActive ? (pathname === href ? 'page' : 'location') : undefined}
                          onClick={closeMobileIfNeeded}
                        >
                          <Icon aria-hidden="true" />
                          <span>{label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="border-t">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Public Sheets">
              <Link href="/public" onClick={closeMobileIfNeeded}>
                <Eye aria-hidden="true" />
                <span>Public Sheets</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}

function NavbarNotifications({
  userId,
  role,
  permissions,
  preferences,
  loading,
}: {
  userId?: string;
  role: UserRole | null;
  permissions: React.ComponentProps<typeof WorkspaceNotifications>['permissions'];
  preferences: React.ComponentProps<typeof WorkspaceNotifications>['notificationPreferences'];
  loading: boolean;
}) {
  if (loading || !userId || !role) return null;

  const allowed =
    role === 'owner' ||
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

export function AppSidebarShell({
  children,
  footer,
}: {
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const pathname = usePathname();
  const { loggedInUser, userAppRole, adminUser, permissions, authSessionLoading } = useAuth();

  const canSearchRecords = userAppRole === 'owner' || userAppRole === 'admin';
  const navItemsToRender = workspaceNavItems(userAppRole, permissions);
  const contextualPage = getContextualPage(pathname);
  const tabItems: WorkspaceNavTabItem[] =
    contextualPage && navItemsToRender.length > 0
      ? [...navItemsToRender, contextualPage]
      : navItemsToRender;

  const activePath = activeWorkspacePath(pathname);
  const currentItem = tabItems.find((item) => item.href === activePath);
  const currentLabel = currentItem?.label ?? getFallbackLabel(pathname);

  return (
    <SidebarProvider>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <SidebarNavContent
        tabItems={tabItems}
        activePath={activePath}
        pathname={pathname}
        userAppRole={userAppRole}
      />
      <SidebarInset className="flex min-h-svh min-w-0 flex-col bg-background">
        <header className="glass-surface sticky top-0 z-30 flex min-h-14 min-w-0 items-center justify-between gap-2 border-b bg-background/95 px-2 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <SidebarTrigger className="size-9 shrink-0" aria-label="Toggle sidebar" />
            <Separator orientation="vertical" className="hidden h-5 sm:block" />
            <div className="hidden lg:hidden">
              <Logo size="sm" href={userAppRole === 'session_manager' ? '/in-session' : '/'} />
            </div>
            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
              {currentItem && currentItem.group !== currentLabel && (
                <span className="hidden items-center gap-1.5 whitespace-nowrap text-muted-foreground sm:flex">
                  {currentItem.group}
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                </span>
              )}
              <span
                className="truncate font-medium [overflow-wrap:anywhere]"
                title={currentLabel}
              >
                {currentLabel}
              </span>
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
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

        <main
          id="main-content"
          tabIndex={-1}
          className="app-workspace flex-1 min-w-0 outline-none"
        >
          {children}
        </main>
        {footer}
      </SidebarInset>
    </SidebarProvider>
  );
}
