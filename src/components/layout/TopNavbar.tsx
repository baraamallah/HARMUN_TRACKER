'use client';

import * as React from 'react';
import Link from 'next/link';
import { RouterProvider, Tabs } from '@heroui/react';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronRight, Eye, Info, LogOut, LogIn, User, Menu, Search, Users2 } from 'lucide-react';
import { activeWorkspacePath, workspaceNavGroups, workspaceNavItems } from '@/lib/workspace-navigation';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Logo } from '@/components/shared/Logo';
import { ThemeToggleButton } from '@/components/shared/theme-toggle-button';
import { signOut, useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { Sheet, SheetContent, SheetTrigger, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Dialog, DialogContent, DialogTrigger, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { NotificationCenter, type SystemNotification } from '@/components/notifications/NotificationCenter';
import { useRestroomAlerts } from '@/hooks/use-restroom-alerts';
import { useParticipantRoster, useStaffRoster } from '@/hooks/use-live-collection';
import { filterParticipantDirectory, filterStaffDirectory, matchesSearch } from '@/lib/dashboard-filters';
import { useConferenceSettings } from '@/hooks/use-conference-settings';
import { useLiveData } from '@/hooks/use-live-data';
import { logger } from '@/lib/logging';
import { setParticipantAttendance } from '@/lib/actions';

function loadNotificationActivity(signal: AbortSignal) {
  return logger.getLogs({ limit: 25, startDate: new Date(Date.now() - 3_600_000), signal });
}

export function TopNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const { loggedInUser, userAppRole, adminUser, permissions, authSessionLoading } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const [isSearchOpen, setIsSearchOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [isMac, setIsMac] = React.useState(false);
  const searchTrigger = React.useRef<HTMLButtonElement>(null);

  const showNotifications = userAppRole === 'owner' ||
    ((userAppRole === 'admin' || userAppRole === 'session_manager') && permissions?.canReceiveNotifications === true);
  const canSearchRecords = userAppRole === 'owner' || userAppRole === 'admin';
  const searchRecords = canSearchRecords && isSearchOpen && search.trim().length >= 2;
  const roster = useParticipantRoster(searchRecords || (showNotifications && adminUser?.notificationPreferences?.restroomAlerts !== false));
  const staff = useStaffRoster(searchRecords);
  const participantMatches = searchRecords ? filterParticipantDirectory(roster.items, search, 'All Schools', 'All Committees').slice(0, 6) : [];
  const staffMatches = searchRecords ? filterStaffDirectory(staff.items, search, 'All Teams').slice(0, 6) : [];
  const { currentDay, restroomThreshold } = useConferenceSettings(showNotifications);
  const adminAlerts = useRestroomAlerts(roster.items, currentDay ? restroomThreshold * 60_000 : Infinity);
  const activity = useLiveData(loadNotificationActivity, 'workspace', showNotifications && canSearchRecords && permissions?.canAccessLogs === true);
  const systemNotifications = (activity.data ?? []).flatMap<SystemNotification>(item => {
    const type = item.category === 'security' ? 'security'
      : item.level === 'error' || item.category === 'error' ? 'error'
      : item.level === 'warning' ? 'warning'
      : item.category === 'system_event' ? 'info'
      : adminUser?.notificationPreferences?.userActivityAlerts && item.category === 'user_action' && item.resourceType !== 'notification' ? 'activity'
      : null;
    if (!type) return [];
    return [{
      id: item.id, timestamp: new Date(item.timestamp), type,
      title: type === 'security' ? 'Security activity' : type === 'error' ? 'Workspace error' : type === 'warning' ? 'Workspace warning' : type === 'activity' ? 'User activity' : 'System update',
      message: 'Open the activity log for details.',
    }];
  });

  const handleMarkBack = async (participantId: string) => {
    const participant = roster.items.find(person => person.id === participantId);
    if (!participant) return false;
    try {
      await setParticipantAttendance([participantId], 'Present', 'status', participant.day);
      roster.refresh();
      toast({ title: 'Participant returned', description: 'Status updated to Present.' });
      return true;
    } catch (error) {
      toast({ title: 'Could not update attendance', description: error instanceof Error ? error.message : undefined, variant: 'destructive' });
      window.dispatchEvent(new CustomEvent('harmun-diagnostic', { detail: 'Attendance update' }));
      return false;
    }
  };

  const handleLogout = async () => {
    try {
      await signOut();
    } catch {
      toast({ title: 'Could not sign out', variant: 'destructive' });
    }
  };

  const getAvatarFallback = () => {
    if (adminUser?.displayName) return adminUser.displayName.substring(0, 2).toUpperCase();
    if (loggedInUser?.email) return loggedInUser.email.substring(0, 2).toUpperCase();
    return 'U';
  };

  const navItemsToRender = workspaceNavItems(userAppRole, permissions);
  const contextualPage = pathname === '/superior-admin/profile'
    ? { href: pathname, label: 'My profile', icon: User, group: 'Administration' as const }
    : pathname === '/about'
      ? { href: pathname, label: 'About', icon: Info, group: 'Conference' as const }
      : null;
  const tabItems = contextualPage && navItemsToRender.length > 0
    ? [...navItemsToRender, contextualPage]
    : navItemsToRender;

  React.useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsSearchOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    if (!isSearchOpen) setSearch('');
  }, [isSearchOpen]);

  React.useEffect(() => {
    setIsMac(/Mac|iPhone|iPad/.test(navigator.platform));
    const openSearch = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.isComposing || event.altKey || event.shiftKey) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener('keydown', openSearch);
    return () => window.removeEventListener('keydown', openSearch);
  }, []);

  React.useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const closeOnDesktop = () => { if (desktop.matches) setIsMobileMenuOpen(false); };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, []);

  const groups = workspaceNavGroups.map(label => ({ label, items: navItemsToRender.filter(item => item.group === label) }))
    .filter(group => group.items.length > 0);
  const searchGroups = groups.map(group => ({
    ...group, items: group.items.filter(item => matchesSearch([item.label, item.href, group.label], search)),
  })).filter(group => group.items.length > 0);
  const showPublicResult = matchesSearch(['Public Sheets roll call attendance'], search);
  const showProfileResult = Boolean(adminUser && matchesSearch(['My profile account'], search));
  const activePath = activeWorkspacePath(pathname);
  const currentItem = tabItems.find(item => item.href === activePath);
  const currentLabel = currentItem?.label
    ?? (pathname === '/superior-admin/profile' ? 'My profile' : pathname === '/about' ? 'About' : 'Workspace');

  function openPage(href: string) {
    setIsSearchOpen(false);
    router.push(href);
  }

  function renderLinks(mobile: boolean) {
    return (
      <nav aria-label="Workspace" className="space-y-6">
        {navItemsToRender.length > 0 && (
          <RouterProvider navigate={(href) => {
            if (mobile) setIsMobileMenuOpen(false);
            router.push(href);
          }}>
            <Tabs orientation="vertical" align="start" selectedKey={currentItem?.href ?? ''} className="workspace-nav-tabs w-full">
              <Tabs.ListContainer className="w-full bg-transparent">
                <Tabs.List aria-label="Workspace pages" className="w-full p-0">
                  {tabItems.map(({ href, icon: Icon, label, group }, index) => (
                    <Tabs.Tab
                      key={href}
                      id={href}
                      href={href}
                      className={`h-auto min-h-9 gap-3 rounded-lg px-3 py-2 text-muted-foreground data-[selected=true]:text-segment-foreground motion-reduce:transition-none ${index > 0 && tabItems[index - 1].group !== group ? 'mt-4' : ''}`}
                      render={(domProps) => {
                        // The href makes this tab an anchor in React Aria.
                        const linkProps = domProps as React.ComponentPropsWithRef<'a'>;
                        return (
                          <Link
                            {...linkProps}
                            href={href}
                            aria-controls={activePath === href ? 'main-content' : undefined}
                            aria-current={activePath === href ? (pathname === href ? 'page' : 'location') : undefined}
                            onClick={(event) => {
                              linkProps.onClick?.(event);
                              if (mobile && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) setIsMobileMenuOpen(false);
                            }}
                          />
                        );
                      }}
                    >
                      <Icon className="size-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                      <span className="min-w-0">{label}</span>
                      <Tabs.Indicator className="rounded-lg bg-segment shadow-none" />
                    </Tabs.Tab>
                  ))}
                </Tabs.List>
              </Tabs.ListContainer>
            </Tabs>
          </RouterProvider>
        )}
        <div className="border-t pt-3">
          <Link href="/public" className="navigation-link" onClick={mobile ? () => setIsMobileMenuOpen(false) : undefined}>
            <Eye className="size-4 shrink-0" strokeWidth={1.5} aria-hidden="true" /> Public Sheets
          </Link>
        </div>
      </nav>
    );
  }

  return (
    <>
      <aside className="app-navigation glass-surface hidden lg:block">
        <div className="mb-5 flex h-14 items-center border-b px-3"><Logo size="sm" href={userAppRole === 'session_manager' ? '/in-session' : '/'} /></div>
        {renderLinks(false)}
      </aside>
      <header className="app-topbar glass-surface sticky top-0 z-30 flex min-h-14 min-w-0 items-center justify-between gap-2 border-b bg-background px-2 sm:px-6">
        <div className="flex min-w-0 items-center gap-1 sm:gap-3">
          <div className="lg:hidden">
            <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="size-10" aria-label="Open workspace navigation"><Menu className="size-5" /></Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[min(86vw,320px)] overflow-y-auto glass-surface data-[state=open]:duration-200 data-[state=closed]:duration-200">
                <SheetTitle>HARMUN Tracker</SheetTitle>
                <SheetDescription className="sr-only">Choose a workspace page</SheetDescription>
                <div className="mt-6">{renderLinks(true)}</div>
              </SheetContent>
            </Sheet>
          </div>
          {currentItem && currentItem.group !== currentLabel && (
            <span className="hidden items-center gap-2 whitespace-nowrap text-sm text-muted-foreground lg:flex">
              {currentItem.group}<ChevronRight className="size-3.5" aria-hidden="true" />
            </span>
          )}
          <span className="min-w-0 py-2 text-sm font-medium [overflow-wrap:anywhere]" title={currentLabel}>{currentLabel}</span>
        </div>
        <div className="flex shrink-0 items-center gap-0.5 sm:gap-2">
          <Dialog open={isSearchOpen} onOpenChange={setIsSearchOpen}>
            <DialogTrigger asChild>
              <Button ref={searchTrigger} variant="outline" aria-label="Search workspace" aria-keyshortcuts="Control+K Meta+K"
                className="size-10 gap-2 px-0 sm:h-9 sm:min-h-9 sm:w-44 sm:justify-start sm:px-3">
                <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="hidden sm:inline">Search</span>
                <kbd className="ml-auto hidden whitespace-nowrap rounded border bg-muted px-1 font-mono text-[11px] text-muted-foreground sm:inline" aria-hidden="true">{isMac ? '⌘ K' : 'Ctrl K'}</kbd>
              </Button>
            </DialogTrigger>
            <DialogContent className="w-[calc(100%-2rem)] gap-0 overflow-hidden rounded-xl p-0"
              onCloseAutoFocus={(event) => {
                event.preventDefault();
                searchTrigger.current?.focus();
              }}>
              <DialogTitle className="sr-only">Search workspace</DialogTitle>
              <DialogDescription className="sr-only">Type to search. Use the arrow keys and Enter to open a result.</DialogDescription>
              <Command label="Search workspace" shouldFilter={false}>
                <CommandInput value={search} onValueChange={setSearch} placeholder={canSearchRecords ? 'Search pages, delegates, or staff' : 'Search pages'} />
                <CommandList>
                  <CommandEmpty>{searchRecords && (roster.loading || staff.loading) ? 'Searching the rosters…' : 'No matching results'}</CommandEmpty>
                  {searchGroups.map(group => (
                    <CommandGroup key={group.label} heading={group.label}>
                      {group.items.map(({ href, icon: Icon, label }) => (
                        <CommandItem key={href} value={href} onSelect={() => openPage(href)}>
                          <Icon className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
                          {label}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  ))}
                  {participantMatches.length > 0 && <CommandGroup heading="Delegates">
                    {participantMatches.map(person => <CommandItem key={person.id} value={`delegate-${person.id}`} onSelect={() => openPage('/participants/' + encodeURIComponent(person.id))}>
                      <User className="size-4 shrink-0 text-muted-foreground" />
                      <span className="min-w-0"><span className="block truncate">{person.name}</span><span className="block truncate text-xs text-muted-foreground">{[person.committee, person.school].filter(Boolean).join(' · ')}</span></span>
                    </CommandItem>)}
                  </CommandGroup>}
                  {staffMatches.length > 0 && <CommandGroup heading="Staff records">
                    {staffMatches.map(person => <CommandItem key={person.id} value={`staff-${person.id}`} onSelect={() => openPage('/staff/' + encodeURIComponent(person.id))}>
                      <Users2 className="size-4 shrink-0 text-muted-foreground" />
                      <span className="min-w-0"><span className="block truncate">{person.name}</span><span className="block truncate text-xs text-muted-foreground">{[person.role, person.team].filter(Boolean).join(' · ')}</span></span>
                    </CommandItem>)}
                  </CommandGroup>}
                  {(showPublicResult || showProfileResult) && <CommandGroup heading="Other pages">
                    {showPublicResult && <CommandItem value="/public" onSelect={() => openPage('/public')}>
                      <Eye className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" /> Public Sheets
                    </CommandItem>}
                    {showProfileResult && (
                      <CommandItem value="My profile" onSelect={() => openPage('/superior-admin/profile')}>
                        <User className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" /> My profile
                      </CommandItem>
                    )}
                  </CommandGroup>}
                </CommandList>
              </Command>
            </DialogContent>
          </Dialog>
          <ThemeToggleButton />


          {!authSessionLoading && loggedInUser && showNotifications && (
            <NotificationCenter 
              alerts={adminAlerts} 
              systemNotifications={systemNotifications}
              onMarkBack={handleMarkBack} 
              userRole={userAppRole}
              permissions={permissions}
              notificationPreferences={adminUser?.notificationPreferences}
            />
          )}

          {authSessionLoading ? (
            <Skeleton className="h-10 w-10 rounded-full" />
          ) : loggedInUser ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Open account menu" className="rounded-full">
                  <Avatar className="h-9 w-9">
                    <AvatarImage src={adminUser?.imageUrl || undefined} alt={adminUser?.displayName || loggedInUser.email || 'User Avatar'} />
                    <AvatarFallback>{getAvatarFallback()}</AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">{adminUser?.displayName || 'User'}</p>
                    <p className="text-xs leading-none text-muted-foreground">{loggedInUser.email}</p>
                  </div>
                </DropdownMenuLabel>
                {userAppRole && <DropdownMenuLabel className="text-xs font-semibold text-muted-foreground -mt-1 capitalize">Role: {userAppRole}</DropdownMenuLabel>}
                <DropdownMenuSeparator />
                {adminUser && (
                  <DropdownMenuItem asChild>
                    <Link href="/superior-admin/profile">
                      <User className="mr-2 h-4 w-4" /><span>My Profile</span>
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem asChild>
                  <Link href="/public">
                    <Eye className="mr-2 h-4 w-4" /><span>Public Sheets</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" /><span>Logout</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button asChild variant="outline">
              <Link href={`/auth/login?redirect=${encodeURIComponent(pathname)}`}>
                <LogIn className="mr-2 h-4 w-4" /><span>Sign In</span>
              </Link>
            </Button>
          )}

        </div>
      </header>
    </>
  );
}
