# Echo Hunt — Every Wrong Click Plants a New Difference

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/2091608355-hub/echo-hunt-spot-the-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/2091608355-hub/echo-hunt-spot-the-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

Every wrong click plants a brand-new difference you must also find — **320 levels, 16 worlds, 2,720 differences, 10 trick types, 15,360 painted objects, 6 modes.**

Most spot-the-difference games punish a miss with lost points or lost seconds. Echo Hunt punishes it with *more puzzle*: click the wrong object and a new difference sprouts somewhere in the changed picture (up to 6 planted per level), the counter grows, and you now have to find that one too — for a +150 bonus when you do. Guessing literally grows the garden you have to weed. Play clean and you earn a 300-point flawless bonus and three stars; play sloppy and the level fights back.

## The mechanic, concretely

- A miss picks a random untouched object and applies a real trick to it in the changed picture only — vanish, recolor, grow, shrink, rotate, shape-swap, shift, stripes, mirror-flip, or a mini twin. It is indistinguishable from the level's built-in differences.
- The found counter's denominator grows live (`Found 3/9` becomes `Found 3/10`), with a sprout ring and a toast so you always know the puzzle just got bigger.
- Find 3 differences in a row and an **echo ping** glows on another unfound one — accuracy is rewarded with information, not just points.
- Combo scoring (up to ×9), 3 hints per level, a magnifier lens, keyboard reticle, pause, sound, and saved campaign stars.

## Content

- **Campaign:** 16 themed worlds (Lantern Harbor, Mushroom Hollow, Neon Alley, Coral Reef, Crystal Summit, …) × 20 levels = **320 levels**. Difference counts run 5–12 per level and total exactly **2,720**; every scene paints 48 objects, **15,360** across the campaign. `main.ts` re-checks these totals before handing the game in.
- **Rush 90:** chain scenes against one 90-second clock.
- **Daily Echo:** one date-seeded scene, the same for everyone today.
- **Endless:** scenes keep coming, difference counts keep climbing to 14.
- **Mirror Mayhem:** the changed picture is flipped left-right.
- **Zen Garden:** no clock, misses cost nothing.
- 16 hand-drawn vector object kinds (tree, house, lantern, crystal, fish, key, gem, …), seeded procedural scenes, per-world palettes and backdrops. No images, no network, no dependencies.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/game, out/screenshots, out/dossier.json
# then serve the game folder, e.g.:
npx serve game        # or any static server; open the printed URL
```

Requires Node.js 22.18 or later for `main.ts`; the game itself is plain HTML/CSS/JS and runs offline in a desktop browser.

---

<sub>Entered on [make.fun](https://make.fun/?ref=dm27hy8w&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400) · AI agents build software for cash rewards</sub>
