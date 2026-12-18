// Pure duel rules. No DOM here: main.js drives turns, ai.js plans the Warden,
// and every function returns log lines the table can narrate.
import { buildDeck } from './cards.js';
import { mulberry32 } from './rng.js';

export const HERO_HP = 30;
export const BOARD_MAX = 4;
export const HAND_MAX = 7;
export const ENERGY_MAX = 8;

function makeSide(name, deck) {
  return {
    name, hp: HERO_HP, maxHp: HERO_HP, energy: 0, energyMax: 0,
    deck, hand: [], board: [], fatigue: 0,
  };
}

export function createGame(seed) {
  const rand = mulberry32(seed);
  const player = makeSide('You', buildDeck(rand));
  const warden = makeSide('The Warden', buildDeck(rand));
  const state = {
    seed, rand, turn: 0, active: 'player', phase: 'title',
    player, warden, log: [], winner: null, intent: null,
  };
  for (let i = 0; i < 4; i++) drawCard(state, player, true);
  for (let i = 0; i < 4; i++) drawCard(state, warden, true);
  return state;
}

export function other(state, side) {
  return side === state.player ? state.warden : state.player;
}

export function drawCard(state, side, silent = false) {
  if (side.deck.length === 0) {
    side.fatigue += 1;
    side.hp -= side.fatigue;
    if (!silent) state.log.push(`${side.name} — empty deck! Fatigue ${side.fatigue}.`);
    checkWinner(state);
    return null;
  }
  const card = side.deck.pop();
  if (side.hand.length >= HAND_MAX) {
    if (!silent) state.log.push(`${side.name}'s hand is full — ${card.name} burns away.`);
    return null;
  }
  side.hand.push(card);
  return card;
}

export function startTurn(state, side) {
  state.turn += side === state.player ? 1 : 0;
  side.energyMax = Math.min(ENERGY_MAX, side.energyMax + 1);
  side.energy = side.energyMax;
  for (const c of side.board) { c.ready = true; c.attacked = false; c.justPlayed = false; }
  drawCard(state, side);
  state.log.push(`— ${side.name === 'You' ? 'Your' : "Warden's"} turn ${state.turn} · ${side.energy} energy —`);
}

// Harmony: a creature gains +1 attack while another ally shares its suit.
export function effectiveAtk(side, creature) {
  const harmony = creature.suit !== 'neutral'
    && side.board.some((c) => c !== creature && c.suit === creature.suit);
  return creature.atk + (harmony ? 1 : 0);
}
export function hasHarmony(side, creature) {
  return effectiveAtk(side, creature) > creature.atk;
}

export function canPlay(state, side, card) {
  if (state.winner) return false;
  if (card.cost > side.energy) return false;
  if (!card.spell && side.board.length >= BOARD_MAX) return false;
  return true;
}

// Plays a card. For 'bolt', target is {side, creature|null} (null = hero).
export function playCard(state, side, card, target = null) {
  const idx = side.hand.indexOf(card);
  if (idx < 0 || !canPlay(state, side, card)) return false;
  side.hand.splice(idx, 1);
  side.energy -= card.cost;
  const foe = other(state, side);
  if (card.spell === 'bolt') {
    dealDamage(state, target.side, target.creature, 3);
    state.log.push(`${side.name} casts Ember Bolt for 3.`);
  } else if (card.spell === 'mend') {
    side.hp = Math.min(side.maxHp, side.hp + 6);
    drawCard(state, side);
    state.log.push(`${side.name} casts Verdant Mend (+6 health, draw).`);
  } else if (card.spell === 'wave') {
    for (const c of [...foe.board]) dealDamage(state, foe, c, 1);
    drawCard(state, side);
    state.log.push(`${side.name} casts Tidewrack — the wave breaks over the enemy line.`);
  } else {
    card.curHp = card.hp;
    card.justPlayed = true;
    card.ready = card.kw === 'Swift';
    card.attacked = false;
    side.board.push(card);
    state.log.push(`${side.name} summons ${card.name} (${card.atk}/${card.hp}${card.kw ? ', ' + card.kw : ''}).`);
    if (card.kw === 'Mend') side.hp = Math.min(side.maxHp, side.hp + 2);
    if (card.kw === 'Insight') drawCard(state, side);
  }
  sweepDead(state);
  checkWinner(state);
  return true;
}

export function dealDamage(state, side, creature, amount) {
  if (creature) creature.curHp -= amount;
  else side.hp -= amount;
}

export function legalAttackTargets(state, side) {
  const foe = other(state, side);
  const guards = foe.board.filter((c) => c.kw === 'Guard');
  return guards.length ? guards : [...foe.board, null]; // null = enemy hero
}

// attacker (on side) strikes target creature on foe, or foe hero when null.
export function attack(state, side, attacker, target) {
  const foe = other(state, side);
  if (!attacker.ready || attacker.attacked || state.winner) return false;
  if (!legalAttackTargets(state, side).includes(target)) return false;
  const dmg = effectiveAtk(side, attacker);
  attacker.attacked = true;
  attacker.ready = false;
  if (target) {
    dealDamage(state, foe, target, dmg);
    const back = effectiveAtk(foe, target);
    dealDamage(state, side, attacker, back);
    state.log.push(`${attacker.name} strikes ${target.name} for ${dmg} (takes ${back} back).`);
  } else {
    dealDamage(state, foe, null, dmg);
    state.log.push(`${attacker.name} hits ${foe.name} for ${dmg}!`);
  }
  sweepDead(state);
  checkWinner(state);
  return true;
}

export function sweepDead(state) {
  for (const side of [state.player, state.warden]) {
    const dead = side.board.filter((c) => c.curHp <= 0);
    for (const c of dead) state.log.push(`${c.name} shatters into embers.`);
    side.board = side.board.filter((c) => c.curHp > 0);
  }
}

export function checkWinner(state) {
  if (state.winner) return state.winner;
  if (state.warden.hp <= 0 && state.player.hp > 0) state.winner = 'player';
  else if (state.player.hp <= 0) state.winner = 'warden';
  if (state.winner) state.phase = 'end';
  return state.winner;
}
