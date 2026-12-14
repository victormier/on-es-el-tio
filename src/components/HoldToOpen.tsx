import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

const HOLD_MS = 1500;

type Props = { onComplete: () => void; label: string; children: ReactNode };

export function HoldToOpen({ onComplete, label, children }: Props) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  const start = () => {
    window.clearTimeout(timer.current);
    setHolding(true);
    timer.current = window.setTimeout(() => {
      setHolding(false);
      onComplete();
    }, HOLD_MS);
  };
  const cancel = () => {
    window.clearTimeout(timer.current);
    setHolding(false);
  };

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <button
      type="button"
      className={`hold ${holding ? 'hold--active' : ''}`}
      aria-label={label}
      onPointerDown={start}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && !e.repeat && start()}
      onKeyUp={cancel}
      onContextMenu={(e) => e.preventDefault()}
      style={{ '--hold-ms': `${HOLD_MS}ms` } as CSSProperties}
    >
      <svg className="hold__ring" viewBox="0 0 60 60" aria-hidden="true">
        <circle cx="30" cy="30" r="26" className="hold__track" />
        <circle cx="30" cy="30" r="26" className="hold__fill" pathLength="100" />
      </svg>
      <span className="hold__icon">{children}</span>
    </button>
  );
}
