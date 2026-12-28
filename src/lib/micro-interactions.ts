'use client';

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Triggers a lightweight, GPU-accelerated particle burst on meaningful task completions.
 * Uses Web Animations API on temporary fixed-position nodes and cleans up automatically.
 */
export function triggerCompletionParticles(origin?: { x: number; y: number }): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (prefersReducedMotion()) return;

  const cx = origin?.x ?? window.innerWidth / 2;
  const cy = origin?.y ?? Math.min(window.innerHeight * 0.32, 260);
  const colors = [
    'hsl(var(--primary))',
    'hsl(var(--chart-2))',
    'hsl(var(--chart-3))',
    'hsl(var(--chart-1))',
  ];

  const container = document.createElement('div');
  container.setAttribute('aria-hidden', 'true');
  container.style.cssText =
    'position:fixed;inset:0;pointer-events:none;z-index:120;overflow:hidden;';
  document.body.appendChild(container);

  const count = 16;
  const animations: Animation[] = [];

  for (let i = 0; i < count; i++) {
    const dot = document.createElement('span');
    const size = 4 + (i % 3) * 2;
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
    const distance = 36 + Math.random() * 44;
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance - 12;

    dot.style.cssText = `
      position:fixed;
      left:${cx}px;
      top:${cy}px;
      width:${size}px;
      height:${size}px;
      border-radius:${i % 2 === 0 ? '9999px' : '2px'};
      background:${colors[i % colors.length]};
      will-change:transform,opacity;
    `;
    container.appendChild(dot);

    const anim = dot.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.4)', opacity: 1 },
        {
          transform: `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px)) scale(1) rotate(${(i * 35) % 180}deg)`,
          opacity: 0.9,
          offset: 0.65,
        },
        {
          transform: `translate(calc(-50% + ${(dx * 1.12).toFixed(1)}px), calc(-50% + ${(dy + 18).toFixed(1)}px)) scale(0.2)`,
          opacity: 0,
        },
      ],
      {
        duration: 560 + (i % 4) * 60,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'forwards',
      },
    );
    animations.push(anim);
  }

  Promise.allSettled(animations.map((a) => a.finished)).finally(() => {
    container.remove();
  });
}
