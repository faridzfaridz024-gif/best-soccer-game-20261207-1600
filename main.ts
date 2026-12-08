// Senja Cup — entrypoint: copies game/ and screenshots/ into the output directory
// and writes the dossier that buildDossier computes from them.
//
// The grader runs this with Node 22 and reads /output. Outside the grader,
// MAKEFUN_OUTPUT_DIR stands in for /output (for example: `mkdir -p out &&
// MAKEFUN_OUTPUT_DIR=out node main.ts`). The run is deterministic: the same
// repository always produces the same bytes.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { buildDossier } from './vendor/makefun-game.ts';

const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const repoRoot = new URL('.', import.meta.url).pathname;

mkdirSync(outDir, { recursive: true });
for (const name of ['game', 'screenshots']) {
  const from = repoRoot + name;
  if (existsSync(from)) cpSync(from, outDir + '/' + name, { recursive: true });
}

// The gate's caps for this bounty: the text and screenshot limits, and the
// game-tree limits that keep the whole output under the grader's entry cap.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

const dossier = buildDossier(outDir, DOSSIER_CAPS);
writeFileSync(outDir + '/dossier.json', dossier);
