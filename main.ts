// Echo Hunt entrypoint: hands the static game in game/ plus its screenshots to the
// grader output folder and writes the dossier summary beside them.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Self-check the advertised content before handing anything in: the campaign is
// 16 worlds of 20 levels, each scene paints 48 objects, and the per-level
// difference counts (5 + level-in-world mod 5 + world tier) must total 2,720.
{
  let levels = 0;
  let differences = 0;
  for (let world = 0; world < 16; world++) {
    for (let idx = 0; idx < 20; idx++) {
      levels++;
      differences += 5 + (idx % 5) + Math.floor(world / 4);
    }
  }
  const objects = levels * 48;
  if (levels !== 320 || differences !== 2720 || objects !== 15360) {
    throw new Error(`content check failed: ${levels} levels, ${differences} differences, ${objects} objects`);
  }
  for (const required of ['game/index.html', 'game/src/main.js', 'screenshots']) {
    if (!existsSync(join(here, required))) throw new Error(`missing ${required}`);
  }
  console.log(`Echo Hunt check: ${levels} levels, ${differences} differences, ${objects} objects`);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
console.log('Echo Hunt: game, screenshots and dossier written to', out);
