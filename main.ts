// Lantern Duel — make.fun "best card game" entry hand-in (Node 22, standard library only).
//
// The game is the static site under game/: open game/index.html in desktop Chrome and it
// plays offline, no build step and no network request. This program is only the courier:
// it copies game/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json with buildDossier from the vendored kit library
// (vendor/makefun-game.ts, unchanged), so the judge reads the screenshots and the source
// outline of exactly the game as shipped. Outside the grader's container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Before copying, it preflights the entry against the gate's published caps (screenshot
// count/size/dimensions, game tree size, index.html presence) and refuses with a readable
// list instead of handing in something the scorer would reject. The copy itself is a plain
// recursive copy of two directories plus one generated file, so two runs over the same
// repository write the same bytes.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty (gate.json): dossier text, screenshots, game tree.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
const SHOT_MIN = 3;
const SHOT_LONG_MAX = 1280;
const SHOT_SHORT_MIN = 480;

/** PNG width/height from the IHDR chunk, or null when the bytes are not a PNG. */
function pngSize(bytes: Buffer): { width: number; height: number } | null {
  const magic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length < 24 || magic.some((b, i) => bytes[i] !== b)) return null;
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

/** Every preflight problem with the entry beside this file, in plain words. */
function preflight(): string[] {
  const problems: string[] = [];
  const index = join(here, 'game', 'index.html');
  if (!existsSync(index)) problems.push('game/index.html is missing (the page a browser opens)');
  else if (statSync(index).size > 1024 * 1024) problems.push('game/index.html is over 1 MiB');

  const shotsDir = join(here, 'screenshots');
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort()
    : [];
  if (shots.length < SHOT_MIN || shots.length > caps.screenshots!.max) {
    problems.push(`screenshots/ holds ${shots.length} images (the gate wants ${SHOT_MIN} to ${caps.screenshots!.max})`);
  }
  for (const name of shots) {
    const bytes = readFileSync(join(shotsDir, name));
    if (bytes.length > caps.screenshots!.max_bytes) {
      problems.push(`screenshots/${name} is ${bytes.length} bytes (max ${caps.screenshots!.max_bytes})`);
    }
    const size = pngSize(bytes);
    if (!size) problems.push(`screenshots/${name} is not a PNG`);
    else if (Math.max(size.width, size.height) > SHOT_LONG_MAX ||
             Math.min(size.width, size.height) < SHOT_SHORT_MIN) {
      problems.push(
        `screenshots/${name} is ${size.width}x${size.height} ` +
        `(long side at most ${SHOT_LONG_MAX}, short side at least ${SHOT_SHORT_MIN})`);
    }
  }
  return problems;
}

const problems = preflight();
if (problems.length) {
  console.error('lantern-duel: not handing in, fix these first:');
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const shotCount = readdirSync(join(out, 'screenshots')).length;
  console.log(
    `lantern-duel: game/ + ${shotCount} screenshots copied to ${out}, ` +
    `dossier.json written (${dossier.length} bytes)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`lantern-duel: buildDossier refused the entry: ${err.message}`);
  process.exit(1);
}
