import fs from "node:fs";
import path from "node:path";

let loaded = false;

/**
 * Loads .env.local and .env into process.env for standalone Node processes
 * (such as the BullMQ worker) without overwriting already-set env vars
 * and without printing any secret values.
 */
export function loadServerEnv(cwd: string = process.cwd()): void {
  if (loaded) return;
  loaded = true;

  for (const filename of [".env.local", ".env"]) {
    const filePath = path.join(cwd, filename);
    if (!fs.existsSync(filePath)) continue;

    const content = fs.readFileSync(filePath, "utf8");
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eqIdx = line.indexOf("=");
      if (eqIdx <= 0) continue;

      const key = line.slice(0, eqIdx).trim();
      let val = line.slice(eqIdx + 1).trim();
      if (
        (val.startsWith("\"") && val.endsWith("\"")) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!(key in process.env)) {
        process.env[key] = val;
      }
    }
  }
}
