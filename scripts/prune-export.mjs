#!/usr/bin/env node
/**
 * Runs after `next build` (see package.json "build"). Deletes files in out/
 * that a static site never serves, to keep it under GitHub Pages' 1 GB limit.
 *
 * __next._full.txt: Next writes one per page, byte-identical to <page>.txt.
 * Only server features read it (resuming a partial prerender, instant
 * navigation tests); the browser router requests <page>.txt and the
 * per-segment files instead. With 6k+ company pages that's ~230 MB.
 */
import { readdir, stat, unlink } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "out");
const UNUSED = new Set(["__next._full.txt"]);

let files = 0;
let bytes = 0;

async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if (UNUSED.has(entry.name)) {
      bytes += (await stat(path)).size;
      await unlink(path);
      files++;
    }
  }
}

try {
  await walk(OUT);
} catch (err) {
  if (err.code === "ENOENT") {
    console.log("No out/ folder; nothing to prune.");
    process.exit(0);
  }
  throw err;
}
console.log(`Pruned ${files} unused files (${(bytes / 1048576).toFixed(0)} MB) from out/.`);
