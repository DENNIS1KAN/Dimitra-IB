#!/usr/bin/env node
// Netlify applies netlify/database/migrations by itself, just before a deploy
// goes live (SPEC §15.7 #30). db/migrations stays the source; this copies the
// SQL across. `npm run db:generate` runs it, and a test fails if they differ.
import { copyFileSync, mkdirSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const from = path.join(root, "db/migrations");
const to = path.join(root, "netlify/database/migrations");
mkdirSync(to, { recursive: true });
for (const f of readdirSync(from)) {
  if (f.endsWith(".sql")) copyFileSync(path.join(from, f), path.join(to, f));
}
