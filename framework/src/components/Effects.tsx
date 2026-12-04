import { useEffect } from 'react';

interface EffectsProps {
  celebration: number;
  onCelebrate: () => void;
  notify: (message: string) => void;
}
export function Effects({ celebration, onCelebrate, notify }: EffectsProps) {
  useEffect(() => {
    if (!celebration || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const container = document.getElementById('confetti');
    if (!container) return;
    const pieces = Array.from({ length: 38 }, (_, index) => {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.style.setProperty(
        '--confetti-color',
        ['#9372ed', '#efb958', '#77b9a2', '#e592bd'][index % 4] ?? '#9372ed',
      );
      piece.style.setProperty('--confetti-left', `${Math.random() * 100}%`);
      piece.style.setProperty('--confetti-delay', `${Math.random() * 0.5}s`);
      container.append(piece);
      return piece;
    });
    const timer = setTimeout(() => {
      for (const piece of pieces) piece.remove();
    }, 3400);
    return () => {
      clearTimeout(timer);
      for (const piece of pieces) piece.remove();
    };
  }, [celebration]);
  useEffect(() => {
    let keys = '';
    const handler = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey
      )
        return;
      keys = (keys + event.key.toLowerCase()).slice(-5);
      if (keys === 'potok') {
        onCelebrate();
        notify('Пасхалка найдена! У тебя отличный поток идей.');
        keys = '';
      }
    };
    window.addEventListener('keydown', handler);
    return () => {
      window.removeEventListener('keydown', handler);
    };
  }, [onCelebrate, notify]);
  return <div id="confetti" aria-hidden="true" />;
}
