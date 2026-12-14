import { useCallback, useEffect, useState } from 'react';
import { confettiBurst } from './confetti';

const MESSAGES = [
  'Caga tió! 🎶',
  'Caga tió, avellanes i torró! 🌰',
  'Molt bé! L’has trobat! 🌟',
  'Quin olfacte! Ets un gran caçador de tiós! 👃',
  'Visca! El tió està content! 🥳',
];

export function useCelebration() {
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(null), 2800);
    return () => window.clearTimeout(timer);
  }, [message]);

  const celebrate = useCallback((origin?: { x: number; y: number }, text?: string) => {
    confettiBurst(origin?.x, origin?.y);
    setMessage(text ?? MESSAGES[Math.floor(Math.random() * MESSAGES.length)]!);
  }, []);

  return { message, celebrate, announce: setMessage };
}

export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="toast" role="status" key={message}>
      {message}
    </div>
  );
}
