import { writeFileSync } from 'node:fs';
import { tioSvg } from '../src/components/tioSvg.ts';

const inner = tioSvg('').replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');

const icon = (cornerRadius: number) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<rect width="512" height="512" rx="${cornerRadius}" fill="#FFF4E0"/>
<circle cx="256" cy="270" r="200" fill="#FFB703" opacity=".25"/>
<svg x="36" y="70" width="440" height="385" viewBox="0 0 160 140" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>
</svg>
`;

writeFileSync(new URL('../public/icon.svg', import.meta.url), icon(112));

const squarePath = process.argv[2];
if (squarePath) writeFileSync(squarePath, icon(0));
