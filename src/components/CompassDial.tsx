import { useEffect, useRef, type RefObject } from 'react';
import { shortestAngleDelta } from '../domain/geo';

const SMOOTHING = 0.14;
const CARDINALS = [
  { label: 'N', angle: 0 },
  { label: 'E', angle: 90 },
  { label: 'S', angle: 180 },
  { label: 'O', angle: 270 },
];

type Props = {
  bearing: number | null;
  headingRef: RefObject<number | null>;
  live: boolean;
};

export function CompassDial({ bearing, headingRef, live }: Props) {
  const roseRef = useRef<HTMLDivElement>(null);
  const needleRef = useRef<HTMLDivElement>(null);
  const bearingRef = useRef(bearing);

  useEffect(() => {
    bearingRef.current = bearing;
  }, [bearing]);

  useEffect(() => {
    let rose = 0;
    let needle = bearingRef.current ?? 0;
    let frame = 0;
    const tick = () => {
      const heading = live ? (headingRef.current ?? 0) : 0;
      rose += shortestAngleDelta(rose, -heading) * SMOOTHING;
      needle += shortestAngleDelta(needle, bearingRef.current ?? needle) * SMOOTHING;
      if (roseRef.current) roseRef.current.style.transform = `rotate(${rose}deg)`;
      if (needleRef.current) needleRef.current.style.transform = `rotate(${needle}deg)`;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [live, headingRef]);

  return (
    <div className="dial">
      <div className="dial__rose" ref={roseRef}>
        {CARDINALS.map(({ label, angle }) => (
          <span key={label} className="dial__cardinal" style={{ transform: `rotate(${angle}deg)` }}>
            <span style={{ transform: `rotate(${-angle}deg)` }}>{label}</span>
          </span>
        ))}
        {Array.from({ length: 24 }, (_, i) => (
          <span key={i} className="dial__tick" style={{ transform: `rotate(${i * 15}deg)` }} />
        ))}
        <div className={`dial__needle ${bearing === null ? 'dial__needle--hidden' : ''}`} ref={needleRef}>
          <svg viewBox="0 0 100 300" aria-hidden="true">
            <path
              d="M50 8 L92 96 Q94 102 87 102 L66 102 L66 170 Q66 178 58 178 L42 178 Q34 178 34 170 L34 102 L13 102 Q6 102 8 96 Z"
              fill="#E63946"
              stroke="#3D2B1F"
              strokeWidth="9"
              strokeLinejoin="round"
            />
            <path d="M50 30 L72 78" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity=".45" />
          </svg>
        </div>
        <span className="dial__hub" />
      </div>
    </div>
  );
}
