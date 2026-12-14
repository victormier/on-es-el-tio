const INK = '#3D2B1F';
const WOOD_DARK = '#8B5A2B';
const WOOD = '#C68B59';
const WOOD_END = '#F2D3A8';
const RED = '#E63946';
const RED_DARK = '#B5222F';
const GREEN = '#2A9D8F';
const GOLD = '#FFB703';

export function tioSvg(className = 'tio-svg'): string {
  return `<svg class="${className}" viewBox="0 0 160 140" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
<ellipse cx="84" cy="130" rx="56" ry="7" fill="${INK}" opacity=".16"/>
<g class="tio-legs">
<path d="M100 92 L95 124 l-9 2" fill="none" stroke="${INK}" stroke-width="12"/>
<path d="M124 92 L129 123 l9 1" fill="none" stroke="${INK}" stroke-width="12"/>
<path d="M100 92 L95 124 l-9 2" fill="none" stroke="${WOOD_DARK}" stroke-width="5"/>
<path d="M124 92 L129 123 l9 1" fill="none" stroke="${WOOD_DARK}" stroke-width="5"/>
</g>
<g class="tio-body">
<path d="M118 46 H34 A13 27 0 0 0 34 100 H118 Z" fill="${WOOD}" stroke="${INK}" stroke-width="5"/>
<path d="M38 84 q12 3 24 0 M78 81 q10 3 20 0 M44 93 q14 3 28 0" fill="none" stroke="${WOOD_DARK}" stroke-width="3.5"/>
<ellipse cx="86" cy="91" rx="5" ry="3" fill="${WOOD_DARK}"/>
<path d="M24 70 C22 46 36 38 56 38 H98 C108 38 110 46 108 56 L106 72 Q96 81 86 72 Q76 82 66 72 Q56 82 46 72 Q35 81 26 71 Z" fill="${GREEN}" stroke="${INK}" stroke-width="5"/>
<path d="M30 61 Q40 68 48 61 Q57 68 66 61 Q75 68 84 61 Q93 68 102 60" fill="none" stroke="${GOLD}" stroke-width="4"/>
<circle cx="44" cy="49" r="2.6" fill="#fff" opacity=".85"/><circle cx="62" cy="48" r="2.6" fill="#fff" opacity=".85"/><circle cx="80" cy="50" r="2.6" fill="#fff" opacity=".85"/><circle cx="96" cy="48" r="2.6" fill="#fff" opacity=".85"/>
<ellipse cx="119" cy="73" rx="23" ry="28" fill="${WOOD_END}" stroke="${INK}" stroke-width="5"/>
<ellipse cx="119" cy="74" rx="15" ry="19" fill="none" stroke="#DDAF7C" stroke-width="2.5"/>
<ellipse cx="119" cy="75" rx="7" ry="9" fill="none" stroke="#DDAF7C" stroke-width="2.5"/>
<ellipse cx="106" cy="82" rx="5.5" ry="3.6" fill="#F28B82"/>
<ellipse cx="132" cy="82" rx="5.5" ry="3.6" fill="#F28B82"/>
<g class="tio-eyes">
<ellipse cx="111" cy="70" rx="3.4" ry="4.4" fill="${INK}"/><circle cx="112.2" cy="68.6" r="1.3" fill="#fff"/>
<ellipse cx="127" cy="70" rx="3.4" ry="4.4" fill="${INK}"/><circle cx="128.2" cy="68.6" r="1.3" fill="#fff"/>
</g>
<circle cx="119" cy="77" r="3.4" fill="${WOOD_DARK}"/>
<path d="M111 83 Q119 94 127 83 Z" fill="#8E2E2E" stroke="${INK}" stroke-width="3"/>
</g>
<g class="tio-hat">
<path d="M97 56 C95 36 104 22 118 17 C134 12 152 18 154 36 C155 44 147 47 143 41 C140 36 137 36 137 44 L139 56 Z" fill="${RED}" stroke="${INK}" stroke-width="5"/>
<path d="M108 26 C116 20 128 18 138 22" fill="none" stroke="#fff" stroke-width="3" opacity=".45"/>
<path d="M95 52 Q118 60 141 52 L141 59 Q118 67 95 59 Z" fill="${RED_DARK}" stroke="${INK}" stroke-width="4"/>
</g>
</svg>`;
}
