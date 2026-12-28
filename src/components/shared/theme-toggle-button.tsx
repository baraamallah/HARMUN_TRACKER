'use client';

import * as React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { prefersReducedMotion } from '@/lib/micro-interactions';
import { Button } from '@/components/ui/button';

type ViewTransitionDoc = Document & {
  startViewTransition?: (cb: () => void) => {
    ready: Promise<void>;
    finished: Promise<void>;
  };
};

export function ThemeToggleButton() {
  const { setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    document.documentElement.classList.remove('navy-blue', 'navy-green', 'magenta');
  }, []);

  const isDark = mounted && resolvedTheme === 'dark';

  function handleToggle(e: React.MouseEvent<HTMLButtonElement>) {
    const nextTheme = isDark ? 'light' : 'dark';
    const root = document.documentElement;

    const applyDomTheme = () => {
      root.classList.remove('navy-blue', 'navy-green', 'magenta', 'light', 'dark');
      root.classList.add(nextTheme);
      root.style.colorScheme = nextTheme;
    };

    const doc = document as ViewTransitionDoc;
    if (!doc.startViewTransition || prefersReducedMotion()) {
      applyDomTheme();
      setTheme(nextTheme);
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX > 0 ? e.clientX : rect.left + rect.width / 2;
    const y = e.clientY > 0 ? e.clientY : rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );

    root.style.setProperty('--theme-x', `${x}px`);
    root.style.setProperty('--theme-y', `${y}px`);
    root.style.setProperty('--theme-r', `${Math.ceil(endRadius)}px`);
    root.classList.add('theme-transitioning');

    const transition = doc.startViewTransition(() => {
      applyDomTheme();
      setTheme(nextTheme);
    });

    transition.finished.finally(() => {
      root.classList.remove('theme-transitioning');
    });
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={handleToggle}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className="relative overflow-hidden"
    >
      <Sun className="size-4 rotate-0 scale-100 transition-all duration-200 dark:-rotate-90 dark:scale-0" />
      <Moon className="absolute size-4 rotate-90 scale-0 transition-all duration-200 dark:rotate-0 dark:scale-100" />
      <span className="sr-only">{isDark ? 'Switch to light theme' : 'Switch to dark theme'}</span>
    </Button>
  );
}
