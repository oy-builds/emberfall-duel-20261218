[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

[![rank](https://make.fun/badge/best-card-game-20261218-0000/oy-builds/emberfall-duel-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

[![reward](https://make.fun/badge/best-card-game-20261218-0000/oy-builds/emberfall-duel-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

# Emberfall Duel

An original browser card battler. You duel the Warden of the Ashen Court across a
three-suit table — Ember, Leaf and Tide. Spend energy crystals, summon creatures
with readable cost / attack / health, chain same-suit Harmony bonuses, hide
behind Guard creatures, strike with Swift ones the turn they land, and read the
Warden's telegraphed intent before you commit. First hero to fall from 30 health
loses.

## Play

Serve the `game/` folder with any static server, or from the repo root:

    node serve.ts

then open http://localhost:8080. Mouse: click a card, then a glowing slot or
target; click one of your ready creatures, then an enemy or the Warden.
Keyboard: 1–7 select a hand card, Enter ends the turn, Esc cancels, R restarts.

## Rules in one breath

Both heroes start at 30 health with a 27-card deck. Energy grows by one crystal
a turn (max 8). Creatures wait a turn before attacking unless Swift; Guard
creatures must be attacked first; two allies sharing a suit gain Harmony (+1
attack each). Ember Bolt burns anything for 3, Verdant Mend heals 6 and draws,
Tidewrack waves 1 damage over the enemy line and draws. An empty deck means
escalating fatigue. The Warden telegraphs his next suit every turn — counter
it, trade up, and finish him before his Storm Leviathan lands.

## Layout

- `game/` — the playable static game (no build step, no network).
- `game/src/cards.js` — suits, the card pool and deck building.
- `game/src/state.js` — pure duel rules: energy, Harmony, Guard, fatigue.
- `game/src/ai.js` — the Warden: readable, counterable choices.
- `game/src/render.js` — DOM cards, SVG creature art, table layout.
- `game/src/audio.js` — WebAudio card snaps, hits and fanfares.
- `screenshots/` — real renders of the game (title, table, win, loss).
- `main.ts` — hands `game/` + `screenshots/` in and writes the dossier.
