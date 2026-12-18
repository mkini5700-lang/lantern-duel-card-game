// Hand-drawn SVG silhouettes for every card: one simple shape-language, tinted by suit.
// Each returns inner SVG markup on a 100x72 stage; the card frame supplies sky and glow.

const PATHS = {
  koi: '<path d="M18 44 Q40 18 66 30 L86 16 L80 38 L88 56 L64 46 Q40 62 18 44Z"/><circle cx="34" cy="38" r="3.4" fill="#fff8"/>',
  moth: '<ellipse cx="50" cy="42" rx="6" ry="17"/><path d="M46 34 Q14 8 10 30 Q8 52 44 46Z"/><path d="M54 34 Q86 8 90 30 Q92 52 56 46Z"/><path d="M46 50 Q22 58 26 68 Q40 66 47 56Z"/><path d="M54 50 Q78 58 74 68 Q60 66 53 56Z"/><path d="M47 26 Q40 14 32 12 M53 26 Q60 14 68 12" stroke-width="3" fill="none"/>',
  fox: '<path d="M28 18 L40 34 Q50 28 60 34 L72 18 L74 44 Q70 64 50 68 Q30 64 26 44Z"/><circle cx="41" cy="46" r="3.2" fill="#fff8"/><circle cx="59" cy="46" r="3.2" fill="#fff8"/><path d="M44 60 Q50 56 56 60 L50 66Z" fill="#fff6"/>',
  giant: '<circle cx="50" cy="20" r="11"/><path d="M34 34 Q50 28 66 34 L72 70 L58 70 L54 50 L46 50 L42 70 L28 70Z"/><path d="M34 38 L16 56 L24 62 L36 50Z M66 38 L84 56 L76 62 L64 50Z"/>',
  knight: '<path d="M50 8 L66 16 L66 40 Q66 60 50 68 Q34 60 34 40 L34 16Z"/><path d="M50 8 L50 68 M34 32 L66 32" stroke="#fff7" stroke-width="4" fill="none"/><circle cx="50" cy="24" r="5" fill="#fff9"/>',
  heron: '<path d="M30 66 L38 40 Q34 24 48 14 L70 10 L52 22 Q60 34 52 46 L70 60 L44 52 L40 66Z"/><circle cx="50" cy="17" r="2.6" fill="#fff8"/>',
  eel: '<path d="M14 52 Q34 22 52 40 Q70 58 88 30 L92 44 Q72 72 50 54 Q30 38 18 62Z"/><circle cx="84" cy="36" r="3" fill="#fff8"/><circle cx="30" cy="30" r="5" fill="#fff5"/><circle cx="44" cy="20" r="3.6" fill="#fff5"/>',
  turtle: '<path d="M18 54 Q22 28 50 26 Q78 28 82 54Z"/><path d="M30 54 L30 64 M70 54 L70 64" stroke-width="7"/><circle cx="88" cy="48" r="7"/><path d="M34 40 Q50 32 66 40 M50 28 L50 52" stroke="#fff6" stroke-width="3.4" fill="none"/>',
  cat: '<path d="M30 26 L36 12 L46 22 Q54 22 64 12 L70 26 Q78 44 66 58 Q50 70 34 58 Q22 44 30 26Z"/><circle cx="41" cy="42" r="3.4" fill="#fff9"/><circle cx="59" cy="42" r="3.4" fill="#fff9"/><path d="M70 58 Q90 56 88 38" stroke-width="6" fill="none"/>',
  pixie: '<circle cx="50" cy="26" r="9"/><path d="M44 36 Q50 34 56 36 L60 62 L50 54 L40 62Z"/><path d="M44 40 Q16 22 14 40 Q24 54 43 48Z"/><path d="M56 40 Q84 22 86 40 Q76 54 57 48Z"/>',
  stag: '<path d="M38 70 L42 44 Q30 40 30 28 L40 34 Q44 24 50 24 Q56 24 60 34 L70 28 Q70 40 58 44 L62 70 L54 70 L50 54 L46 70Z"/><path d="M42 26 Q30 10 20 12 M58 26 Q70 10 80 12" stroke-width="4" fill="none"/>',
  owl: '<path d="M30 20 Q50 8 70 20 Q80 44 66 62 Q50 72 34 62 Q20 44 30 20Z"/><circle cx="41" cy="36" r="8" fill="#fff8"/><circle cx="59" cy="36" r="8" fill="#fff8"/><circle cx="41" cy="36" r="3.4" fill="#223"/><circle cx="59" cy="36" r="3.4" fill="#223"/><path d="M45 50 L55 50 L50 58Z" fill="#fff8"/>',
  flame: '<path d="M50 6 Q66 28 62 44 Q74 38 72 54 Q68 70 50 70 Q32 70 28 54 Q26 38 38 44 Q34 28 50 6Z"/><path d="M50 34 Q60 48 54 60 Q50 66 44 60 Q40 48 50 34Z" fill="#fff7"/>',
  wave: '<path d="M8 48 Q26 24 44 42 Q58 56 72 40 Q84 28 94 38 L94 56 Q78 68 60 56 Q40 42 24 58 Q14 66 8 60Z"/><path d="M16 34 Q34 14 52 30" stroke-width="6" fill="none"/>',
  bloom: '<circle cx="50" cy="40" r="9" fill="#fff8"/><path d="M50 12 Q60 26 50 34 Q40 26 50 12Z M78 40 Q64 50 56 40 Q64 30 78 40Z M50 68 Q40 54 50 46 Q60 54 50 68Z M22 40 Q36 30 44 40 Q36 50 22 40Z"/>',
  moon: '<path d="M66 8 Q34 20 34 42 Q34 64 66 72 Q44 76 30 58 Q16 40 28 22 Q42 4 66 8Z"/><path d="M74 22 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3Z" fill="#fff9"/>',
  burst: '<path d="M50 4 L58 30 L84 18 L66 40 L94 44 L68 54 L84 74 L58 60 L50 78 L42 60 L16 74 L32 54 L6 44 L34 40 L16 18 L42 30Z"/><circle cx="50" cy="42" r="10" fill="#fff8"/>',
};

/** Full inline SVG for a card's art window, tinted with the suit colour. */
export function cardArt(card, suit) {
  const body = PATHS[card.art] || PATHS.flame;
  return `<svg viewBox="0 0 100 80" preserveAspectRatio="xMidYMid slice" class="art-svg" aria-hidden="true">
    <defs><linearGradient id="sky-${card.id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${suit.deep}"/><stop offset="1" stop-color="#10182e"/>
    </linearGradient></defs>
    <rect width="100" height="80" fill="url(#sky-${card.id})"/>
    <circle cx="50" cy="42" r="30" fill="${suit.color}" opacity="0.28"/>
    <circle cx="50" cy="42" r="21" fill="${suit.color}" opacity="0.22"/>
    <g fill="${suit.color}" stroke="${suit.color}" stroke-linecap="round">${body}</g>
    <g fill="#ffe9b0"><circle cx="14" cy="14" r="1.6"/><circle cx="86" cy="12" r="1.4"/>
    <circle cx="78" cy="66" r="1.5"/><circle cx="12" cy="64" r="1.3"/></g>
  </svg>`;
}

/** A paper lantern with a suit glyph burning inside: the Great Lantern, card backs, title. */
export function lanternSvg(color, glyph, cls = '') {
  return `<svg viewBox="0 0 100 120" class="lantern-svg ${cls}" aria-hidden="true">
    <line x1="50" y1="0" x2="50" y2="14" stroke="#c9a45c" stroke-width="3"/>
    <rect x="34" y="12" width="32" height="8" rx="3" fill="#8a5a2b"/>
    <ellipse cx="50" cy="58" rx="38" ry="40" fill="${color}" opacity="0.92"/>
    <ellipse cx="50" cy="58" rx="38" ry="40" fill="none" stroke="#00000033" stroke-width="2"/>
    <path d="M22 34 Q50 46 78 34 M14 58 Q50 70 86 58 M22 82 Q50 94 78 82" fill="none" stroke="#0000002e" stroke-width="3"/>
    <ellipse cx="50" cy="58" rx="16" ry="38" fill="none" stroke="#00000026" stroke-width="3"/>
    <text x="50" y="70" text-anchor="middle" font-size="34" font-weight="900" fill="#fffbe8">${glyph}</text>
    <rect x="36" y="96" width="28" height="7" rx="3" fill="#8a5a2b"/>
    <path d="M42 103 l-3 14 M50 103 l0 16 M58 103 l3 14" stroke="#e8b64c" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

/** Mothmother portrait: a pale moth queen over a dark moon. */
export function mothmotherSvg() {
  return `<svg viewBox="0 0 100 100" class="portrait-svg" aria-hidden="true">
    <circle cx="50" cy="50" r="48" fill="#241a3d"/>
    <circle cx="50" cy="46" r="30" fill="#e9e2ff" opacity="0.9"/>
    <g fill="#4a3577">
      <path d="M46 44 Q8 14 6 42 Q6 66 44 58Z"/><path d="M54 44 Q92 14 94 42 Q94 66 56 58Z"/>
      <ellipse cx="50" cy="56" rx="7" ry="24"/>
      <path d="M46 36 Q36 18 24 16 M54 36 Q64 18 76 16" stroke="#4a3577" stroke-width="4" fill="none"/>
    </g>
    <circle cx="44" cy="50" r="3.4" fill="#ffd76a"/><circle cx="56" cy="50" r="3.4" fill="#ffd76a"/>
    <path d="M42 66 Q50 71 58 66" stroke="#ffd76a" stroke-width="3" fill="none" stroke-linecap="round"/>
  </svg>`;
}

/** You, the Lantern Keeper: a hooded figure holding the light. */
export function keeperSvg() {
  return `<svg viewBox="0 0 100 100" class="portrait-svg" aria-hidden="true">
    <circle cx="50" cy="50" r="48" fill="#12303a"/>
    <circle cx="68" cy="62" r="17" fill="#ffb84c" opacity="0.35"/>
    <path d="M50 14 Q72 22 70 48 L76 88 L26 88 L32 48 Q30 22 50 14Z" fill="#1d6a6e"/>
    <circle cx="50" cy="40" r="14" fill="#f2c99a"/>
    <path d="M34 36 Q50 20 66 36 Q58 26 50 27 Q42 26 34 36Z" fill="#14494d"/>
    <circle cx="45" cy="41" r="2.4" fill="#263"/><circle cx="55" cy="41" r="2.4" fill="#263"/>
    <path d="M45 49 Q50 52 55 49" stroke="#a66" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <ellipse cx="68" cy="64" rx="10" ry="12" fill="#ffb84c"/>
    <text x="68" y="70" text-anchor="middle" font-size="13" font-weight="900" fill="#fffbe8">▲</text>
  </svg>`;
}
