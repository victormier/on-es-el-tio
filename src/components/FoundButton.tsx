import type { MouseEvent } from 'react';

export function FoundButton({ onFound }: { onFound: (origin: { x: number; y: number }) => void }) {
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    onFound({ x: rect.left + rect.width / 2, y: rect.top });
  };
  return (
    <button type="button" className="btn btn--gold btn--wide" onClick={handleClick}>
      L’he trobat! 🎉
    </button>
  );
}
