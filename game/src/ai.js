// The Warden: a readable opponent. It telegraphs the suit it means to play,
// prefers favourable trades, respects Guard, and only burns a Bolt on a real
// threat or lethal — so a player can plan around it and counter it.
import { canPlay, effectiveAtk, legalAttackTargets } from './state.js';

export function telegraphIntent(state) {
  const w = state.warden;
  const nextEnergy = Math.min(8, w.energyMax + 1);
  const affordable = w.hand.filter((c) => c.cost <= nextEnergy)
    .sort((a, b) => b.cost - a.cost);
  if (!affordable.length) return { suit: 'neutral', label: 'The Warden gathers strength…' };
  const suit = affordable[0].suit;
  const names = { ember: 'Ember ▲', leaf: 'Leaf ●', tide: 'Tide ◆', neutral: 'Ash ✦' };
  return { suit, label: `Warden's intent: ${names[suit]} next turn` };
}

// Ordered list of plays for this turn: [{card, target}] — main.js animates them.
export function planPlays(state) {
  const w = state.warden;
  const plays = [];
  let energy = w.energy;
  let boardRoom = 4 - w.board.length;
  const hand = [...w.hand].sort((a, b) => b.cost - a.cost);
  for (const card of hand) {
    if (card.cost > energy) continue;
    if (card.spell === 'bolt') {
      const threat = [...state.player.board].sort((a, b) => effectiveAtk(state.player, b) - effectiveAtk(state.player, a))[0];
      const lethal = state.player.hp <= 3;
      if (lethal) { plays.push({ card, target: { side: state.player, creature: null } }); energy -= card.cost; }
      else if (threat && threat.curHp <= 3 && effectiveAtk(state.player, threat) >= 4) {
        plays.push({ card, target: { side: state.player, creature: threat } }); energy -= card.cost;
      }
      continue;
    }
    if (card.spell === 'mend' && w.hp > 16) continue;
    const waveValue = state.player.board.filter((c) => c.curHp <= 1).length;
    if (card.spell === 'wave' && state.player.board.length < 2 && waveValue === 0) continue;
    if (!card.spell && boardRoom <= 0) continue;
    plays.push({ card, target: null });
    energy -= card.cost;
    if (!card.spell) boardRoom -= 1;
  }
  return plays.filter((p) => canPlay(state, w, p.card) || p.card.cost <= w.energy);
}

// One attack decision at a time so the table can animate each strike.
export function planAttack(state) {
  const w = state.warden;
  const ready = w.board.filter((c) => c.ready && !c.attacked);
  if (!ready.length || state.winner) return null;
  const targets = legalAttackTargets(state, w);
  // Lethal first.
  const face = targets.includes(null) ? ready.find((c) => effectiveAtk(w, c) >= state.player.hp) : null;
  if (face) return { attacker: face, target: null };
  // Favourable trade: kill without dying, biggest victim first.
  let best = null;
  for (const attacker of ready) {
    for (const target of targets) {
      if (!target) continue;
      const kills = effectiveAtk(w, attacker) >= target.curHp;
      const survives = effectiveAtk(state.player, target) < attacker.curHp;
      const score = (kills ? 10 : 0) + (survives ? 5 : 0) + effectiveAtk(state.player, target);
      if (!best || score > best.score) best = { attacker, target, score, kills };
    }
  }
  if (best && best.kills) return best;
  // Otherwise pressure the hero if the way is open, else chip the weakest guard.
  if (targets.includes(null)) {
    const attacker = ready.sort((a, b) => effectiveAtk(w, b) - effectiveAtk(w, a))[0];
    return { attacker, target: null };
  }
  if (best) return best;
  return null;
}
