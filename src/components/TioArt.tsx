import { tioSvg } from './tioSvg';

const markup = tioSvg();

export function TioArt({ className = '' }: { className?: string }) {
  return <span className={`tio-art ${className}`} dangerouslySetInnerHTML={{ __html: markup }} />;
}
