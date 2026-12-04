[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/daring-otter-85/vowel-heist-20261204/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/daring-otter-85/vowel-heist-20261204/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Vowel Heist

**The vowels were stolen. Put them back — before the clock runs out.**

An original browser word game. No install, no network: serve `game/` with any
static server and open `index.html` in desktop Chrome.

## The twist

Every word shows its consonants — only the vowels are missing. You never guess
the whole word; you hunt the vowels. `C_M P_T_R` can only be so many words,
and the consonants decide.

## How to play

- **Type a vowel** (A E I O U) on the keyboard, or tap the on-screen vowel
  keys — it lands in the next empty slot. **Backspace** takes one back.
- **Enter** checks the word. Right vowels lock in green (+10 each). Wrong ones
  are wiped (−10 each) and your streak breaks.
- Each word has **15 seconds**. Too slow and it slips away.
- Finish a word for a bonus: **50 + 5 per second left**, multiplied by your
  streak (up to ×5).
- One heist is **10 words**. Words get longer as the heat rises.
- **Daily Heist**: the same 10 words for everyone, every day (seeded by date).
  **New Heist**: a fresh random vault. Best score is kept in the browser, and
  the end screen gives you a one-line result to copy and challenge a friend.

## Files

- `game/index.html` — the three screens (start / play / end)
- `game/style.css` — the vault-at-night look
- `game/src/words.js` — the word bank, the seeded picker, the daily seed
- `game/src/engine.js` — the rules: scoring, streaks, timers, word flow
- `game/src/audio.js` — synthesized Web Audio effects (no audio files)
- `game/src/ui.js` — screens, keyboard, clock, on-screen keys, demo states
- `game/src/main.js` — boot
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## Run it locally

```sh
node serve.ts        # if you have the kit's serve script, or:
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

Screenshot demo states (used to take the entry's screenshots, same code path
as real play): `?shot=start`, `?shot=play`, `?shot=end` (e.g.
`http://localhost:8080/?shot=play`).

## Playtest

Headless-Chrome playtest: the game boots with no console errors, typing
vowels fills slots, Enter checks them, the timer counts down, and a full
10-word heist reaches the end screen with a score and stats. See the
screenshots in `screenshots/`.
