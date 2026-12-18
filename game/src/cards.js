// The three suits of Emberfall. Colour AND shape carry the suit, so a card
// reads at thumbnail size: Ember is an orange flame, Leaf a green leaf,
// Tide a blue droplet. Neutral cards wear a grey diamond.
import { shuffled } from './rng.js';

export const SUITS = {
  ember: { name: 'Ember', glyph: '▲', hue: '#ff7a2f', deep: '#7a2408', glow: '#ffb37a' },
  leaf: { name: 'Leaf', glyph: '●', hue: '#57c84b', deep: '#174d16', glow: '#a8ec9b' },
  tide: { name: 'Tide', glyph: '◆', hue: '#35a7e8', deep: '#0d3d63', glow: '#9fdcff' },
  neutral: { name: 'Ash', glyph: '✦', hue: '#b9b3a4', deep: '#3d3a33', glow: '#e8e2d2' },
};

// kind picks the SVG creature silhouette in render.js; text is the rules line.
export const CARD_POOL = [
  { id: 'cinder-imp', name: 'Cinder Imp', suit: 'ember', kind: 'imp', cost: 1, atk: 2, hp: 1, kw: 'Swift', text: 'Swift — attacks the turn it lands.' },
  { id: 'magma-hound', name: 'Magma Hound', suit: 'ember', kind: 'hound', cost: 3, atk: 4, hp: 3, kw: '', text: 'Its bark is mostly lava.' },
  { id: 'pyre-phoenix', name: 'Pyre Phoenix', suit: 'ember', kind: 'phoenix', cost: 5, atk: 5, hp: 5, kw: 'Swift', text: 'Swift. Born again, angrier.' },
  { id: 'ember-bolt', name: 'Ember Bolt', suit: 'ember', kind: 'bolt', cost: 2, spell: 'bolt', text: 'Deal 3 damage to any creature or hero.' },
  { id: 'moss-sprite', name: 'Moss Sprite', suit: 'leaf', kind: 'sprite', cost: 1, atk: 1, hp: 3, kw: 'Mend', text: 'On play: restore 2 health to your hero.' },
  { id: 'thornback', name: 'Thornback', suit: 'leaf', kind: 'thorn', cost: 3, atk: 2, hp: 6, kw: 'Guard', text: 'Guard — enemies must attack it first.' },
  { id: 'elder-treant', name: 'Elder Treant', suit: 'leaf', kind: 'treant', cost: 6, atk: 6, hp: 8, kw: 'Guard', text: 'Guard. Older than the court itself.' },
  { id: 'verdant-mend', name: 'Verdant Mend', suit: 'leaf', kind: 'mend', cost: 2, spell: 'mend', text: 'Restore 6 health. Draw a card.' },
  { id: 'ripple-eel', name: 'Ripple Eel', suit: 'tide', kind: 'eel', cost: 2, atk: 3, hp: 2, kw: '', text: 'Hard to hold. Harder to dodge.' },
  { id: 'coral-golem', name: 'Coral Golem', suit: 'tide', kind: 'golem', cost: 4, atk: 3, hp: 7, kw: 'Guard', text: 'Guard. A reef that learned to walk.' },
  { id: 'storm-leviathan', name: 'Storm Leviathan', suit: 'tide', kind: 'leviathan', cost: 7, atk: 8, hp: 7, kw: '', text: 'The tide, arriving all at once.' },
  { id: 'tidewrack', name: 'Tidewrack', suit: 'tide', kind: 'wave', cost: 3, spell: 'wave', text: 'Deal 1 damage to every enemy creature. Draw a card.' },
  { id: 'ash-knight', name: 'Ash Knight', suit: 'neutral', kind: 'knight', cost: 2, atk: 2, hp: 3, kw: '', text: 'Sworn to whoever is still standing.' },
  { id: 'lantern-golem', name: 'Lantern Golem', suit: 'neutral', kind: 'lantern', cost: 4, atk: 4, hp: 5, kw: 'Insight', text: 'On play: draw a card.' },
];

const DECK_RECIPE = [
  ['cinder-imp', 2], ['magma-hound', 2], ['pyre-phoenix', 1], ['ember-bolt', 2],
  ['moss-sprite', 2], ['thornback', 2], ['elder-treant', 1], ['verdant-mend', 2],
  ['ripple-eel', 2], ['coral-golem', 2], ['storm-leviathan', 1], ['tidewrack', 2],
  ['ash-knight', 2], ['lantern-golem', 2],
];

let uid = 0;
export function instantiate(def) {
  uid += 1;
  return { ...def, uid, curHp: def.hp ?? 0, ready: false, attacked: false, justPlayed: false };
}

export function buildDeck(rand) {
  const cards = [];
  for (const [id, copies] of DECK_RECIPE) {
    const def = CARD_POOL.find((c) => c.id === id);
    for (let i = 0; i < copies; i++) cards.push(instantiate(def));
  }
  return shuffled(cards, rand);
}

export const DECK_SIZE = DECK_RECIPE.reduce((sum, [, copies]) => sum + copies, 0);

export function cardById(id) {
  return instantiate(CARD_POOL.find((c) => c.id === id));
}
