// Entry: Saltwind — a pirate trading voyage
// Competition: best-pirate-game-20261130-1000
// Play: an 8-minute voyage between 5 trading ports, with a live wind model,
//   naval combat, ship upgrades, and random events on the open sea.
// Revision: fixed a missing COLORS import when sinking an enemy ship, and the
//   main loop now tolerates a single bad frame instead of crashing.
//
// Saltwind — the entry program (Node 22, standard library only). It hands the
// game in: it copies this directory's game/ and screenshots/ to /output and
// writes /output/dossier.json with the vendored make.fun library, which the
// judge reads. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: the dossier text is capped at 160 KiB, at most 4
// screenshots of 256 KiB each, game/ at most 993 files and 48 MiB, and no path
// under game/ over 1000 bytes. A run that breaks one refuses loudly here,
// where the maker can read it, instead of silently failing in the grader.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`Saltwind handed in: game/ + screenshots/ + dossier.json in ${out}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
