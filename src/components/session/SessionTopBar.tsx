'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import {
  ArrowLeft,
  Cloud,
  CloudOff,
  Download,
  Gavel,
  Loader2,
  LogIn,
  Maximize2,
  Menu,
  Minimize2,
  Moon,
  Play,
  RotateCcw,
  Settings2,
  Sun,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { exportCommitteeJson } from '@/lib/session/storage';
import { useMunSession } from './SessionContext';

export function SessionTopBar() {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const { toast } = useToast();
  const { loggedInUser } = useAuth();
  const { state, syncStatus, resetSession } = useMunSession();
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);

  React.useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      toast({ title: 'Fullscreen is not available in this browser', variant: 'destructive' });
    }
  };

  const handleExport = () => {
    if (state.members.length === 0) {
      toast({ title: 'No members to export', description: 'Add countries before exporting.' });
      return;
    }
    exportCommitteeJson(state);
    toast({ title: 'Committee exported', description: `Saved ${state.committeeName} as JSON.` });
    setMenuOpen(false);
  };

  const handleReset = () => {
    resetSession();
    toast({ title: 'Session reset', description: 'Cleared committee roster and debate timers.' });
    setMenuOpen(false);
  };

  const isLive = pathname.startsWith('/session/live') || pathname === '/live';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4">
        <div className="flex min-w-0 items-center gap-3">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Open session menu" className="shrink-0">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72">
              <SheetHeader className="text-left">
                <SheetTitle className="flex items-center gap-2 text-[#0c4a63] dark:text-[#7ad1ea]">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#0c4a63] text-white">
                    <Gavel className="h-4 w-4" />
                  </span>
                  HARMUN Session
                </SheetTitle>
                <SheetDescription>
                  Standalone Model UN chair console & committee setup.
                </SheetDescription>
              </SheetHeader>
              <nav className="mt-6 flex flex-col gap-1.5">
                <Button
                  asChild
                  variant={!isLive ? 'secondary' : 'ghost'}
                  className="justify-start"
                  onClick={() => setMenuOpen(false)}
                >
                  <Link href="/session/setup">
                    <Settings2 className="mr-2 h-4 w-4" />
                    Committee Setup
                  </Link>
                </Button>
                <Button
                  asChild
                  variant={isLive ? 'secondary' : 'ghost'}
                  className="justify-start"
                  onClick={() => setMenuOpen(false)}
                >
                  <Link href="/session/live">
                    <Play className="mr-2 h-4 w-4" />
                    Live Session
                  </Link>
                </Button>
                <Separator className="my-2" />
                {loggedInUser ? (
                  <Button
                    asChild
                    variant="ghost"
                    className="justify-start"
                    onClick={() => setMenuOpen(false)}
                  >
                    <Link href="/in-session">
                      <ArrowLeft className="mr-2 h-4 w-4" />
                      Back to HARMUN Tracker
                    </Link>
                  </Button>
                ) : (
                  <Button
                    asChild
                    variant="ghost"
                    className="justify-start"
                    onClick={() => setMenuOpen(false)}
                  >
                    <Link href={`/auth/login?redirect=${encodeURIComponent(pathname)}`}>
                      <LogIn className="mr-2 h-4 w-4" />
                      Sign in with HARMUN
                    </Link>
                  </Button>
                )}
                <Separator className="my-2" />
                <Button variant="ghost" className="justify-start" onClick={handleExport}>
                  <Download className="mr-2 h-4 w-4" />
                  Export Committee (.json)
                </Button>
                <Button
                  variant="ghost"
                  className="justify-start text-destructive hover:text-destructive"
                  onClick={handleReset}
                >
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Reset Session
                </Button>
              </nav>
            </SheetContent>
          </Sheet>

          <Link href="/session/setup" className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
              <Gavel className="h-4 w-4 text-[#0c4a63] dark:text-[#7ad1ea]" />
            </span>
            <span className="truncate text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              HARMUN <span className="font-normal text-slate-500 dark:text-slate-400">Session</span>
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-1.5">
          {state.linkedCommittee ? (
            <Badge
              variant={syncStatus === 'synced' ? 'secondary' : 'outline'}
              className="hidden gap-1 text-[11px] sm:inline-flex"
            >
              {syncStatus === 'syncing' || syncStatus === 'loading' ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : syncStatus === 'synced' ? (
                <Cloud className="h-3 w-3 text-emerald-600" />
              ) : (
                <CloudOff className="h-3 w-3 text-amber-600" />
              )}
              {syncStatus === 'syncing'
                ? 'Syncing…'
                : syncStatus === 'loading'
                  ? 'Loading…'
                  : syncStatus === 'synced'
                    ? 'Synced'
                    : syncStatus === 'migration_needed'
                      ? 'Local cache'
                      : 'Sync issue'}
            </Badge>
          ) : !loggedInUser ? (
            <Button asChild size="sm" variant="ghost" className="hidden text-xs sm:inline-flex">
              <Link href={`/auth/login?redirect=${encodeURIComponent(pathname)}`}>
                <LogIn className="mr-1.5 h-3.5 w-3.5" />
                Sign in
              </Link>
            </Button>
          ) : null}

          <div className="hidden items-center gap-1 rounded-lg bg-slate-100 p-1 sm:flex dark:bg-slate-900">
            <Button
              asChild
              size="sm"
              variant={!isLive ? 'default' : 'ghost'}
              className={!isLive ? 'bg-[#0c4a63] text-white hover:bg-[#09394d]' : ''}
            >
              <Link href="/session/setup">Setup</Link>
            </Button>
            <Button
              asChild
              size="sm"
              variant={isLive ? 'default' : 'ghost'}
              className={isLive ? 'bg-[#0c4a63] text-white hover:bg-[#09394d]' : ''}
            >
              <Link href="/session/live">Live Session</Link>
            </Button>
          </div>

          <Separator orientation="vertical" className="mx-1 hidden h-6 sm:block" />

          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
            aria-label="Toggle color theme"
          >
            {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </Button>
        </div>
      </div>
    </header>
  );
}
