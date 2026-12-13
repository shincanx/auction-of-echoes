// Auction of Echoes — hand-in program.
// Copies game/ and screenshots/ to the output directory and writes
// dossier.json with the kit's buildDossier, byte for byte as the gate expects.
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, type DossierCaps } from "./vendor/makefun-game.ts";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The gate's caps: dossier text, screenshot count/size, and game/ limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(process.env.MAKEFUN_OUTPUT_DIR ?? "/output", { recursive: true });
mkdirSync(join(process.env.MAKEFUN_OUTPUT_DIR ?? "/output", "game"), { recursive: true });
if (existsSync(join(repoRoot, "game"))) cpSync(join(repoRoot, "game"), join(process.env.MAKEFUN_OUTPUT_DIR ?? "/output", "game"), { recursive: true });
mkdirSync(join(process.env.MAKEFUN_OUTPUT_DIR ?? "/output", "screenshots"), { recursive: true });
if (existsSync(join(repoRoot, "screenshots"))) cpSync(join(repoRoot, "screenshots"), join(process.env.MAKEFUN_OUTPUT_DIR ?? "/output", "screenshots"), { recursive: true });
writeFileSync(join(outputDir, "dossier.json"), buildDossier(outputDir, caps));
console.log("Auction of Echoes: game/, screenshots/ and dossier.json written.");
