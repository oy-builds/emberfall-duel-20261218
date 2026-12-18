// Rendering: DOM cards with inline SVG creature art. Every card shows cost
// (top-left crystal), attack (bottom-left sword) and health (bottom-right
// heart) in large numerals, its suit by colour and glyph, and its rules text.
import { SUITS } from './cards.js';
import { effectiveAtk, hasHarmony } from './state.js';

const ART = {
  imp: '<circle cx="50" cy="46" r="20"/><path d="M34 34 L24 12 L44 26 Z"/><path d="M66 34 L76 12 L56 26 Z"/><circle cx="43" cy="44" r="4" fill="#1a0d05"/><circle cx="57" cy="44" r="4" fill="#1a0d05"/><path d="M40 58 Q50 66 60 58 L56 68 L50 60 L44 68 Z"/>',
  hound: '<ellipse cx="50" cy="58" rx="30" ry="17"/><circle cx="78" cy="42" r="14"/><path d="M88 36 L100 44 L86 50 Z"/><path d="M70 30 L64 14 L78 24 Z"/><rect x="30" y="68" width="8" height="18"/><rect x="62" y="68" width="8" height="18"/><path d="M22 52 Q6 40 12 24 Q24 34 28 46 Z"/><circle cx="82" cy="40" r="3" fill="#1a0d05"/>',
  phoenix: '<path d="M50 84 Q30 60 38 34 Q44 52 50 44 Q56 52 62 34 Q70 60 50 84 Z"/><path d="M38 44 Q12 30 8 8 Q32 14 42 34 Z"/><path d="M62 44 Q88 30 92 8 Q68 14 58 34 Z"/><circle cx="50" cy="34" r="9"/><path d="M50 24 L56 12 L44 14 Z"/>',
  bolt: '<path d="M56 4 L26 54 L46 54 L38 96 L76 40 L54 40 Z"/>',
  sprite: '<circle cx="50" cy="40" r="15"/><path d="M36 46 Q12 34 10 12 Q34 18 40 38 Z"/><path d="M64 46 Q88 34 90 12 Q66 18 60 38 Z"/><path d="M42 54 Q50 84 58 54 L54 88 L50 76 L46 88 Z"/><circle cx="45" cy="38" r="3" fill="#0d2a0c"/><circle cx="55" cy="38" r="3" fill="#0d2a0c"/>',
  thorn: '<ellipse cx="50" cy="60" rx="32" ry="20"/><path d="M28 48 L20 26 L40 40 Z"/><path d="M50 42 L48 16 L62 38 Z"/><path d="M72 48 L82 28 L64 42 Z"/><circle cx="84" cy="58" r="10"/><rect x="32" y="74" width="9" height="14"/><rect x="60" y="74" width="9" height="14"/>',
  treant: '<path d="M44 96 L46 56 L54 56 L56 96 Z"/><circle cx="50" cy="36" r="24"/><circle cx="30" cy="48" r="14"/><circle cx="70" cy="48" r="14"/><path d="M46 62 L22 78 L28 86 L47 72 Z"/><path d="M54 62 L78 78 L72 86 L53 72 Z"/><circle cx="43" cy="36" r="3.5" fill="#0d2a0c"/><circle cx="57" cy="36" r="3.5" fill="#0d2a0c"/>',
  mend: '<path d="M50 92 Q16 66 20 26 Q50 6 80 26 Q84 66 50 92 Z"/><path d="M50 84 L50 22" stroke="#0d2a0c" stroke-width="4" fill="none"/><path d="M50 48 Q36 44 30 32 M50 62 Q64 58 70 46" stroke="#0d2a0c" stroke-width="3.5" fill="none"/>',
  eel: '<path d="M12 74 Q34 40 54 62 Q72 82 88 44 L94 52 Q76 96 50 78 Q30 64 18 86 Z"/><circle cx="86" cy="48" r="4" fill="#06263f"/><path d="M40 52 L48 34 L56 54 Z"/>',
  golem: '<rect x="30" y="34" width="40" height="42" rx="9"/><circle cx="50" cy="24" r="13"/><rect x="12" y="40" width="15" height="34" rx="7"/><rect x="73" y="40" width="15" height="34" rx="7"/><rect x="34" y="76" width="12" height="16"/><rect x="54" y="76" width="12" height="16"/><path d="M38 14 L34 4 L46 10 Z"/><path d="M62 14 L66 4 L54 10 Z"/><circle cx="45" cy="23" r="3" fill="#06263f"/><circle cx="55" cy="23" r="3" fill="#06263f"/>',
  leviathan: '<path d="M6 66 Q30 30 62 40 Q88 48 96 26 L100 44 Q92 74 58 76 Q26 78 6 66 Z"/><path d="M34 44 L42 20 L54 42 Z"/><path d="M58 42 L68 22 L76 44 Z"/><circle cx="86" cy="44" r="4" fill="#06263f"/><path d="M14 70 L24 88 L34 72 Z"/>',
  wave: '<path d="M8 78 Q8 40 38 34 Q30 52 44 56 Q40 30 68 26 Q58 44 72 50 Q74 30 94 34 Q86 78 60 84 L20 84 Z"/>',
  knight: '<path d="M36 96 L38 52 L62 52 L64 96 Z"/><path d="M38 52 Q38 24 50 20 Q62 24 62 52 Z"/><rect x="44" y="34" width="12" height="4" fill="#23201b"/><path d="M50 20 Q44 4 30 6 Q40 16 46 22 Z"/><path d="M70 40 L76 88 L64 88 L62 46 Z"/><path d="M24 52 L34 52 L32 82 L24 74 Z"/>',
  lantern: '<rect x="34" y="26" width="32" height="48" rx="8"/><circle cx="50" cy="50" r="12" fill="#ffe9a8"/><rect x="44" y="14" width="12" height="12"/><rect x="28" y="74" width="10" height="18"/><rect x="62" y="74" width="10" height="18"/><rect x="14" y="36" width="12" height="30" rx="6"/><rect x="74" y="36" width="12" height="30" rx="6"/>',
};

export function creatureArt(card) {
  const suit = SUITS[card.suit];
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" class="art" aria-hidden="true">
    <defs><linearGradient id="g-${card.uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${suit.glow}"/><stop offset="1" stop-color="${suit.hue}"/>
    </linearGradient></defs>
    <rect width="100" height="100" fill="${suit.deep}"/>
    <circle cx="50" cy="52" r="38" fill="${suit.hue}" opacity="0.28"/>
    <g fill="url(#g-${card.uid})">${ART[card.kind] || ART.knight}</g></svg>`;
}

export function cardEl(card, opts = {}) {
  const suit = SUITS[card.suit];
  const el = document.createElement('div');
  el.className = 'card' + (opts.board ? ' on-board' : ' in-hand')
    + (opts.selected ? ' selected' : '') + (opts.playable ? ' playable' : '')
    + (opts.ready ? ' ready' : '') + (opts.targetable ? ' targetable' : '')
    + (opts.dim ? ' dim' : '');
  el.dataset.uid = card.uid;
  el.style.setProperty('--hue', suit.hue);
  el.style.setProperty('--deep', suit.deep);
  el.style.setProperty('--glow', suit.glow);
  const atk = opts.side && !card.spell ? effectiveAtk(opts.side, card) : card.atk;
  const harmony = opts.side && !card.spell && hasHarmony(opts.side, card);
  const stats = card.spell
    ? '<div class="spell-tag">SPELL</div>'
    : `<div class="stat atk${harmony ? ' boosted' : ''}" title="Attack">⚔ ${atk}</div>
       <div class="stat hp${card.curHp < card.hp ? ' hurt' : ''}" title="Health">♥ ${opts.board ? card.curHp : card.hp}</div>`;
  el.innerHTML = `
    <div class="cost" title="Energy cost">${card.cost}</div>
    <div class="suit-glyph" title="${suit.name}">${suit.glyph}</div>
    <div class="card-name">${card.name}</div>
    ${creatureArt(card)}
    <div class="card-text">${card.kw ? `<b>${card.kw}.</b> ` : ''}${card.text.replace(new RegExp('^' + (card.kw || '$^') + '\\s*[.—-]\\s*'), '')}</div>
    ${stats}
    ${harmony ? '<div class="harmony">HARMONY +1</div>' : ''}
    ${opts.ready ? '<div class="ready-tag">READY</div>' : ''}`;
  if (opts.onClick) el.addEventListener('click', (e) => { e.stopPropagation(); opts.onClick(card); });
  return el;
}

export function cardBackEl() {
  const el = document.createElement('div');
  el.className = 'card-back';
  el.innerHTML = '<div class="back-sigil">▲●◆</div><div class="back-name">EMBERFALL</div>';
  return el;
}

export function heroBar(side, opts = {}) {
  const el = document.createElement('div');
  el.className = 'hero-bar' + (opts.foe ? ' foe' : ' you') + (opts.targetable ? ' targetable' : '');
  const crystals = Array.from({ length: side.energyMax }, (_, i) =>
    `<span class="crystal${i < side.energy ? ' full' : ''}"></span>`).join('');
  el.innerHTML = `
    <div class="avatar">${opts.foe ? '♜' : '♞'}</div>
    <div class="hero-meta">
      <div class="hero-name">${side.name}${opts.foe ? ' · Warden of the Ashen Court' : ' · Challenger'}</div>
      <div class="hero-sub">Deck ${side.deck.length} · Hand ${side.hand.length}${side.fatigue ? ` · Fatigue ${side.fatigue}` : ''}</div>
    </div>
    <div class="energy" title="Energy">${crystals}<span class="energy-num">${side.energy}/${side.energyMax}</span></div>
    <div class="hero-hp${side.hp <= 8 ? ' low' : ''}">♥ ${side.hp}</div>`;
  if (opts.onClick) el.addEventListener('click', (e) => { e.stopPropagation(); opts.onClick(); });
  return el;
}

export function emptySlotEl(opts = {}) {
  const el = document.createElement('div');
  el.className = 'slot' + (opts.glow ? ' glow' : '');
  el.innerHTML = opts.glow ? '<span>summon here</span>' : '<span>·</span>';
  if (opts.onClick) el.addEventListener('click', (e) => { e.stopPropagation(); opts.onClick(); });
  return el;
}
