'use client';

import * as React from 'react';
import { CaseUpper, Check, Copy, Eraser, List } from 'lucide-react';
import { cn } from '@/lib/utils';

type SelectionRange = { start: number; end: number; top: number; left: number };

function setNativeTextareaValue(el: HTMLTextAreaElement, nextValue: string) {
  const setter = Object.getOwnPropertyDescriptor(
    window.HTMLTextAreaElement.prototype,
    'value',
  )?.set;
  setter?.call(el, nextValue);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

const Textarea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<'textarea'>>(
  ({ className, onSelect, onBlur, onKeyUp, onMouseUp, ...props }, ref) => {
    const innerRef = React.useRef<HTMLTextAreaElement | null>(null);
    const [selection, setSelection] = React.useState<SelectionRange | null>(null);
    const [copied, setCopied] = React.useState(false);

    const setCombinedRef = React.useCallback(
      (node: HTMLTextAreaElement | null) => {
        innerRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );

    const updateSelection = React.useCallback(() => {
      const el = innerRef.current;
      if (!el || el.readOnly || el.disabled) {
        setSelection(null);
        return;
      }
      const start = el.selectionStart ?? 0;
      const end = el.selectionEnd ?? 0;
      if (end - start < 1) {
        setSelection(null);
        return;
      }
      const rect = el.getBoundingClientRect();
      const clampedLeft = Math.max(
        110,
        Math.min(window.innerWidth - 110, rect.left + rect.width / 2),
      );
      const clampedTop = Math.max(48, rect.top - 8);
      setSelection({ start, end, top: clampedTop, left: clampedLeft });
    }, []);

    React.useEffect(() => {
      if (!selection) return;
      const hide = () => setSelection(null);
      window.addEventListener('scroll', hide, true);
      window.addEventListener('resize', hide);
      return () => {
        window.removeEventListener('scroll', hide, true);
        window.removeEventListener('resize', hide);
      };
    }, [selection]);

    function replaceSelection(transform: (text: string) => string) {
      const el = innerRef.current;
      if (!el || !selection) return;
      const before = el.value.slice(0, selection.start);
      const selected = el.value.slice(selection.start, selection.end);
      const after = el.value.slice(selection.end);
      const replaced = transform(selected);
      setNativeTextareaValue(el, before + replaced + after);
      el.focus();
      el.setSelectionRange(selection.start, selection.start + replaced.length);
      setSelection(null);
    }

    async function handleCopy() {
      const el = innerRef.current;
      if (!el || !selection) return;
      try {
        await navigator.clipboard.writeText(el.value.slice(selection.start, selection.end));
        setCopied(true);
        window.setTimeout(() => {
          setCopied(false);
          setSelection(null);
        }, 900);
      } catch {
        setSelection(null);
      }
    }

    return (
      <>
        <textarea
          ref={setCombinedRef}
          onSelect={(e) => {
            onSelect?.(e);
            updateSelection();
          }}
          onMouseUp={(e) => {
            onMouseUp?.(e);
            updateSelection();
          }}
          onKeyUp={(e) => {
            onKeyUp?.(e);
            updateSelection();
          }}
          onBlur={(e) => {
            onBlur?.(e);
            // Allow toolbar button click before hiding
            window.setTimeout(() => setSelection(null), 160);
          }}
          className={cn(
            'flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
            className,
          )}
          {...props}
        />

        {selection && (
          <div
            role="toolbar"
            aria-label="Text selection actions"
            onMouseDown={(e) => e.preventDefault()}
            style={{ top: `${selection.top}px`, left: `${selection.left}px` }}
            className="animate-toolbar-pop fixed z-[110] flex -translate-x-1/2 -translate-y-full items-center gap-0.5 rounded-lg border bg-popover p-1 text-popover-foreground shadow-lg"
          >
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium hover:bg-accent hover:text-accent-foreground"
              title="Copy selection"
            >
              {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                replaceSelection((txt) => (txt === txt.toUpperCase() ? txt.toLowerCase() : txt.toUpperCase()))
              }
              className="inline-flex size-7 items-center justify-center rounded-md hover:bg-accent hover:text-accent-foreground"
              title="Toggle uppercase"
              aria-label="Toggle uppercase"
            >
              <CaseUpper className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                replaceSelection((txt) =>
                  txt
                    .split('\n')
                    .map((line) => (line.startsWith('• ') ? line.slice(2) : `• ${line}`))
                    .join('\n'),
                )
              }
              className="inline-flex size-7 items-center justify-center rounded-md hover:bg-accent hover:text-accent-foreground"
              title="Toggle bullet list"
              aria-label="Toggle bullet list"
            >
              <List className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => replaceSelection(() => '')}
              className="inline-flex size-7 items-center justify-center rounded-md text-destructive hover:bg-destructive/10"
              title="Delete selected text"
              aria-label="Delete selected text"
            >
              <Eraser className="size-3.5" />
            </button>
          </div>
        )}
      </>
    );
  },
);
Textarea.displayName = 'Textarea';

export { Textarea };
