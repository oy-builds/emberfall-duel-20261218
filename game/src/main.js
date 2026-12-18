// Emberfall Duel — boot, screens and turn flow. Rules live in state.js,
// the Warden in ai.js, DOM in render.js; this file only conducts.
import { createGame, startTurn, playCard, attack, canPlay, legalAttackTargets } from './state.js';
import { planPlays, planAttack, telegraphIntent } from './ai.js';
import { cardEl, cardBackEl, heroBar, emptySlotEl } from './render.js';
import { cardById } from './cards.js';
import { seedFromUrl } from './rng.js';
import { stageShot } from './shots.js';
import { sfx } from './audio.js';

const stage = document.getElementById('stage');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let state = createGame(seedFromUrl(location.search));
let selected = null;      // hand card awaiting a slot/target
let attacker = null;      // ready creature awaiting a victim
let busy = false;         // Warden is acting

if (shot) stageShot(state, shot);

function el(tag, cls, html = '') {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  node.innerHTML = html;
  return node;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function render() {
  stage.innerHTML = '';
  if (state.phase === 'title') return renderTitle();
  if (state.phase === 'end') return renderEnd();
  renderTable();
}

function renderTitle() {
  const screen = el('div', 'screen');
  screen.append(
    el('div', 'suit-trio', '<span class="e">▲ EMBER</span><span class="l">● LEAF</span><span class="t">◆ TIDE</span>'),
    el('h1', '', 'EMBERFALL<br>DUEL'),
    el('h2', '', 'Out-duel the Warden of the Ashen Court'),
  );
  const showcase = el('div', 'showcase');
  for (const id of ['pyre-phoenix', 'elder-treant', 'storm-leviathan']) {
    showcase.append(cardEl(cardById(id), { board: true }));
  }
  screen.append(showcase);
  const rules = el('div', 'rules-grid');
  rules.innerHTML = `
    <div class="rule"><b>⚔ Summon &amp; strike</b>Click a card, then a slot. Click a READY creature, then an enemy — or the Warden himself. First hero to 0 ♥ falls.</div>
    <div class="rule"><b>▲●◆ Harmony</b>Two allies of one suit: both gain +1 ⚔. Ember burns fast, Leaf endures, Tide sweeps.</div>
    <div class="rule"><b>🛡 Guard &amp; Swift</b>Guard creatures must be attacked first. Swift creatures strike the turn they land.</div>
    <div class="rule"><b>👁 Read the Warden</b>His intent is telegraphed every turn. Hold your Bolt for his Leviathan — or finish him first.</div>`;
  screen.append(rules);
  const btn = el('button', 'big-btn', '⚔ &nbsp;Begin the Duel');
  btn.addEventListener('click', beginDuel);
  screen.append(btn, el('p', '', 'Mouse or keyboard: 1–7 pick a card · Enter ends turn · Esc cancels · R restarts. Energy crystals grow by one each turn, up to 8.'));
  stage.append(screen);
}

function renderEnd() {
  const won = state.winner === 'player';
  const screen = el('div', 'screen');
  screen.append(
    el('div', 'suit-trio', won ? '<span class="e">▲</span><span class="l">●</span><span class="t">◆</span>' : '<span class="e">♜</span>'),
    el('h1', '', won ? 'VICTORY' : 'DEFEAT'),
    el('h2', '', won ? 'The Ashen Court is yours. The embers bow.' : 'The Warden keeps his court… this time.'),
    el('p', '', `Final health — You ♥ ${Math.max(0, state.player.hp)} · The Warden ♥ ${Math.max(0, state.warden.hp)} · Duel lasted ${state.turn} turns.<br>${state.log[state.log.length - 1] || ''}`),
  );
  const showcase = el('div', 'showcase');
  for (const c of (won ? state.player.board : state.warden.board).slice(0, 3)) {
    showcase.append(cardEl(c, { board: true, side: won ? state.player : state.warden }));
  }
  if (showcase.children.length) screen.append(showcase);
  const btn = el('button', 'big-btn', won ? '↻ &nbsp;Duel Again' : '↻ &nbsp;Challenge Again');
  btn.addEventListener('click', () => location.assign(location.pathname));
  screen.append(btn);
  stage.append(screen);
}

function renderTable() {
  const p = state.player;
  const w = state.warden;
  const boltAiming = selected && selected.spell === 'bolt';
  const targets = attacker ? legalAttackTargets(state, p) : [];

  stage.append(heroBar(w, {
    foe: true,
    targetable: Boolean((attacker && targets.includes(null)) || boltAiming),
    onClick: () => aimAt(null),
  }));

  const foeHand = el('div', 'foe-hand');
  for (let i = 0; i < w.hand.length; i++) foeHand.append(cardBackEl());
  stage.append(foeHand);

  const foeBoard = el('div', 'board-row');
  for (const c of w.board) {
    foeBoard.append(cardEl(c, {
      board: true, side: w,
      targetable: Boolean(boltAiming || (attacker && targets.includes(c))),
      onClick: () => aimAt(c),
    }));
  }
  for (let i = w.board.length; i < 4; i++) foeBoard.append(emptySlotEl());
  stage.append(foeBoard);

  const mid = el('div', 'mid-strip');
  mid.append(el('div', 'intent', `👁 ${state.intent ? state.intent.label : 'The Warden watches…'}`));
  mid.append(el('div', 'log', state.log[state.log.length - 1] || 'Your move.'));
  const endBtn = el('button', '', busy ? 'Warden acts…' : 'End Turn ⏎');
  endBtn.disabled = busy || Boolean(state.winner);
  endBtn.addEventListener('click', endPlayerTurn);
  const concede = el('button', 'concede', 'Concede');
  concede.disabled = busy || Boolean(state.winner);
  concede.addEventListener('click', () => {
    state.player.hp = 0;
    state.log.push('You lower your banner. The Warden inclines his head.');
    state.winner = 'warden';
    state.phase = 'end';
    sfx.lose();
    render();
  });
  mid.append(endBtn, concede);
  stage.append(mid);

  const myBoard = el('div', 'board-row');
  for (const c of p.board) {
    myBoard.append(cardEl(c, {
      board: true, side: p, ready: c.ready && !c.attacked && !busy,
      targetable: Boolean(boltAiming),
      selected: attacker === c,
      onClick: () => pickAttacker(c),
    }));
  }
  const summoning = selected && !selected.spell;
  for (let i = p.board.length; i < 4; i++) {
    myBoard.append(emptySlotEl({ glow: Boolean(summoning), onClick: summoning ? summonSelected : null }));
  }
  stage.append(myBoard);

  stage.append(heroBar(p, { targetable: Boolean(boltAiming), onClick: () => aimAtHeroSelf() }));

  const hand = el('div', 'hand-row');
  for (const c of p.hand) {
    hand.append(cardEl(c, {
      playable: !busy && canPlay(state, p, c),
      dim: !canPlay(state, p, c),
      selected: selected === c,
      onClick: () => pickHandCard(c),
    }));
  }
  stage.append(hand);
  stage.append(el('div', 'hint', hintText()));
}

function hintText() {
  if (busy) return 'The Warden is moving — watch his line…';
  if (selected && selected.spell === 'bolt') return 'Ember Bolt: click any creature or hero to burn it for 3. Esc cancels.';
  if (selected) return `${selected.name}: click a glowing slot to summon. Esc cancels.`;
  if (attacker) return `${attacker.name} is ready: click an enemy${legalAttackTargets(state, state.player).includes(null) ? ' or the Warden' : ' (Guard blocks the Warden)'} to strike.`;
  return 'Click a glowing card to play it · click a READY creature to attack · Enter ends your turn.';
}

function pickHandCard(card) {
  if (busy || state.winner) return;
  if (!canPlay(state, state.player, card)) return;
  attacker = null;
  if (card.spell && card.spell !== 'bolt') {
    playCard(state, state.player, card);
    selected = null;
    sfx.spell();
    afterAction();
    return;
  }
  selected = selected === card ? null : card;
  sfx.select();
  render();
}

function summonSelected() {
  if (!selected) return;
  const card = selected;
  selected = null;
  playCard(state, state.player, card);
  sfx.play();
  afterAction();
}

function pickAttacker(card) {
  if (busy || state.winner) return;
  if (selected && selected.spell === 'bolt') return aimAt(card, state.player);
  if (!card.ready || card.attacked) return;
  selected = null;
  attacker = attacker === card ? null : card;
  sfx.draw();
  render();
}

function aimAt(creature, side = state.warden) {
  if (busy || state.winner) return;
  if (selected && selected.spell === 'bolt') {
    const card = selected;
    selected = null;
    playCard(state, state.player, card, { side, creature });
    sfx.spell();
    afterAction();
    return;
  }
  if (attacker && side === state.warden) {
    const atk = attacker;
    attacker = null;
    if (attack(state, state.player, atk, creature)) {
      sfx.hit();
      afterAction();
    } else render();
  }
}
function aimAtHeroSelf() {
  if (selected && selected.spell === 'bolt') aimAt(null, state.player);
}

function afterAction() {
  render();
  if (state.winner) {
    if (state.winner === 'player') sfx.win(); else sfx.lose();
    setTimeout(render, 650);
  }
}

function beginDuel() {
  state.phase = 'play';
  startTurn(state, state.player);
  state.intent = telegraphIntent(state);
  sfx.turn();
  render();
}

async function endPlayerTurn() {
  if (busy || state.winner) return;
  selected = null; attacker = null; busy = true;
  startTurn(state, state.warden);
  render();
  await sleep(650);
  for (const play of planPlays(state)) {
    if (state.winner) break;
    if (playCard(state, state.warden, play.card, play.target)) {
      if (play.card.spell) sfx.spell(); else sfx.play();
      render();
      await sleep(720);
    }
  }
  let guard = 0;
  while (!state.winner && guard++ < 8) {
    const move = planAttack(state);
    if (!move) break;
    if (attack(state, state.warden, move.attacker, move.target)) {
      sfx.hit();
      if (state.player.hp <= 8) sfx.hurt();
      render();
      await sleep(720);
    } else break;
  }
  busy = false;
  if (state.winner) { afterAction(); return; }
  startTurn(state, state.player);
  state.intent = telegraphIntent(state);
  sfx.turn();
  render();
}

document.addEventListener('keydown', (e) => {
  if (state.phase === 'title' && (e.key === 'Enter' || e.key === ' ')) return beginDuel();
  if (e.key === 'r' || e.key === 'R') return location.assign(location.pathname);
  if (state.phase !== 'play' || busy) return;
  if (e.key === 'Escape') { selected = null; attacker = null; render(); }
  else if (e.key === 'Enter') endPlayerTurn();
  else if (/^[1-7]$/.test(e.key)) {
    const card = state.player.hand[Number(e.key) - 1];
    if (card) pickHandCard(card);
  }
});
stage.addEventListener('click', () => {
  if (selected || attacker) { selected = null; attacker = null; render(); }
});

render();
