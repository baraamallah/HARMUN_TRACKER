'use client';

import * as React from 'react';
import Link from 'next/link';
import { RouterProvider, Tabs } from '@heroui/react';
import { useRouter } from 'next/navigation';
import { Eye, type LucideIcon } from 'lucide-react';

export interface WorkspaceNavTabItem {
  href: string;
  label: string;
  icon: LucideIcon;
  group: string;
}

interface WorkspaceNavLinksProps {
  hasNavItems: boolean;
  tabItems: WorkspaceNavTabItem[];
  activePath: string;
  pathname: string;
  currentHref: string;
  onNavigate?: () => void;
}

export function WorkspaceNavLinks({
  hasNavItems,
  tabItems,
  activePath,
  pathname,
  currentHref,
  onNavigate,
}: WorkspaceNavLinksProps) {
  const router = useRouter();

  const handleLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    originalOnClick?: React.MouseEventHandler<HTMLAnchorElement>,
  ) => {
    originalOnClick?.(event);
    if (onNavigate && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      onNavigate();
    }
  };

  return (
    <nav aria-label="Workspace" className="space-y-6">
      {hasNavItems && (
        <RouterProvider
          navigate={(href) => {
            onNavigate?.();
            router.push(href);
          }}
        >
          <Tabs orientation="vertical" align="start" selectedKey={currentHref} className="workspace-nav-tabs w-full">
            <Tabs.ListContainer className="w-full bg-transparent">
              <Tabs.List aria-label="Workspace pages" className="w-full p-0">
                {tabItems.map(({ href, icon: Icon, label, group }, index) => {
                  const isActive = activePath === href;
                  const startsGroup = index > 0 && tabItems[index - 1].group !== group;
                  return (
                    <Tabs.Tab
                      key={href}
                      id={href}
                      href={href}
                      className={`h-auto min-h-9 gap-3 rounded-lg px-3 py-2 text-muted-foreground data-[selected=true]:text-segment-foreground motion-reduce:transition-none ${startsGroup ? 'mt-4' : ''}`}
                      render={(domProps) => {
                        const linkProps = domProps as React.ComponentPropsWithRef<'a'>;
                        return (
                          <Link
                            {...linkProps}
                            href={href}
                            aria-controls={isActive ? 'main-content' : undefined}
                            aria-current={isActive ? (pathname === href ? 'page' : 'location') : undefined}
                            onClick={(event) => handleLinkClick(event, linkProps.onClick)}
                          />
                        );
                      }}
                    >
                      <Icon className="size-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                      <span className="min-w-0">{label}</span>
                      <Tabs.Indicator className="rounded-lg bg-segment shadow-none" />
                    </Tabs.Tab>
                  );
                })}
              </Tabs.List>
            </Tabs.ListContainer>
          </Tabs>
        </RouterProvider>
      )}
      <div className="border-t pt-3">
        <Link href="/public" className="navigation-link" onClick={onNavigate}>
          <Eye className="size-4 shrink-0" strokeWidth={1.5} aria-hidden="true" /> Public Sheets
        </Link>
      </div>
    </nav>
  );
}
