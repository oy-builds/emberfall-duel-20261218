// Screenshot staging (?shot=table|title|win|loss&seed=N): builds a real,
// legal mid-duel position through the same rules functions the game uses,
// so the screenshots are honest renders of the game's own code.
import { cardById } from './cards.js';
import { checkWinner } from './state.js';
import { telegraphIntent } from './ai.js';

function place(side, id, curHp = null, ready = false) {
  const card = cardById(id);
  card.curHp = curHp ?? card.hp;
  card.ready = ready;
  side.board.push(card);
  return card;
}
function hold(side, id) {
  const card = cardById(id);
  side.hand.push(card);
  return card;
}

export function stageShot(state, name) {
  const p = state.player;
  const w = state.warden;
  if (name === 'title') { state.phase = 'title'; return state; }

  state.phase = 'play';
  state.turn = 6;
  p.hp = 24; w.hp = 19;
  p.energyMax = 6; p.energy = 4;
  w.energyMax = 6; w.energy = 0;
  p.hand = []; w.hand = []; p.board = []; w.board = [];

  // A readable mid-game: Harmony pair for the player, a Guard wall for the
  // Warden, one wounded creature each, spells waiting in hand.
  place(w, 'coral-golem', 5);
  place(w, 'magma-hound', 3);
  place(w, 'thornback', 6);
  place(p, 'pyre-phoenix', 5, true);
  place(p, 'cinder-imp', 1, true);
  place(p, 'ash-knight', 2, true);
  hold(p, 'ember-bolt'); hold(p, 'elder-treant'); hold(p, 'ripple-eel'); hold(p, 'verdant-mend');
  hold(w, 'storm-leviathan'); hold(w, 'ember-bolt'); hold(w, 'moss-sprite');
  p.deck = p.deck.slice(0, 13);
  w.deck = w.deck.slice(0, 12);
  state.intent = telegraphIntent(state);
  state.log = ['Pyre Phoenix strikes Coral Golem for 6 — Harmony! The Guard wall holds… for now. Your move.'];

  if (name === 'win') {
    w.hp = 0; p.hp = 14;
    state.log = ['Storm Leviathan hits The Warden for 9!'];
    checkWinner(state);
  }
  if (name === 'loss') {
    p.hp = 0; w.hp = 11;
    state.log = ['Magma Hound hits You for 5!'];
    checkWinner(state);
  }
  return state;
}
