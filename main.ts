// Hand-in program for Glass Harbor.
//
// Copies game/ and screenshots/ from this repository into the output
// directory (/output in the grader, $MAKEFUN_OUTPUT_DIR elsewhere) and
// writes dossier.json there with the kit's buildDossier. The output
// directory itself is never deleted — only its contents are cleared,
// with a chmod guard so read-only leftovers cannot block the copy.
import { buildDossier } from './vendor/makefun-game.ts';
import {
  chmodSync, copyFileSync, existsSync, mkdirSync, readdirSync,
  rmSync, statSync, writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// Caps from the competition rules: 160 KiB of dossier text, at most 4
// screenshots of at most 256 KiB, game/ at most 993 entries / 48 MiB.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function clearContents(dir: string): void {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    makeWritable(path);
    rmSync(path, { recursive: true, force: true });
  }
}

function makeWritable(path: string): void {
  try {
    const st = statSync(path);
    chmodSync(path, st.isDirectory() ? 0o755 : 0o644);
    if (st.isDirectory()) {
      for (const name of readdirSync(path)) makeWritable(join(path, name));
    }
  } catch {
    // A vanished or unchmoddable entry is left for rmSync to report.
  }
}

function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  // Sorted entries keep the copy order (and therefore the output) identical
  // across runs and filesystems.
  for (const name of readdirSync(from).sort()) {
    const src = join(from, name);
    const dst = join(to, name);
    if (statSync(src).isDirectory()) copyTree(src, dst);
    else copyFileSync(src, dst);
  }
}

function main(): void {
  mkdirSync(outputDir, { recursive: true });
  clearContents(outputDir);
  copyTree(join(repoRoot, 'game'), join(outputDir, 'game'));
  copyTree(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'));
  const dossier = buildDossier(outputDir, CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`glass-harbor: wrote game/, screenshots/ and dossier.json (${dossier.length} bytes) to ${outputDir}`);
}

main();
