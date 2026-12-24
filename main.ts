// main.ts — hands Shepherd of the Walking Mountains to the grader:
// copies game/ and screenshots/ into the output dir and writes dossier.json
// with the kit's buildDossier, byte-identical on every run.
import { cpSync, mkdirSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const root = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || "/output";

for (const name of ["game", "screenshots"]) {
  if (!existsSync(join(root, name))) throw new Error(`missing ${name}/ beside main.ts`);
}
mkdirSync(out, { recursive: true });
for (const name of ["game", "screenshots"]) {
  const dest = join(out, name);
  if (existsSync(dest)) rmSync(dest, { recursive: true, force: true });
  cpSync(join(root, name), dest, { recursive: true });
}

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, "dossier.json"), dossier);
console.log(`dossier.json written (${dossier.length} bytes) with game/ and screenshots/`);
