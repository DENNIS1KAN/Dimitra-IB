import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { cohorts, type User } from "@/db/schema";
import { activeCohortIds, loadStudentAccess } from "./access";
import { extensionOf } from "./content-type";

// Study guides (SPEC §15.7 #28): self-contained HTML/JS lessons kept in
// guides/<slug>/ and served behind the login by /app/guide/[slug]/[file].
// Dimitra's corrections are edits to guides/<slug>/unit-N.js, nothing else.

/** cohorts.subject (free text, typed in the admin form) -> guide folder. */
const GUIDES: Record<string, string> = { chemistry: "chemistry" };

const slugForSubject = (subject: string) => GUIDES[subject.trim().toLowerCase()] ?? null;

/** Where the guide for a course opens, or null when the subject has none. */
export function guideHref(subject: string): string | null {
  const slug = slugForSubject(subject);
  return slug && `/app/guide/${slug}/index.html`;
}

/**
 * Not a fourth gating rule: Rule 3 (active account) plus the first clause of
 * Rule 1 (an ACTIVE enrollment), asked about the subject instead of one week.
 */
export async function canOpenGuide(user: User, slug: string): Promise<boolean> {
  if (!Object.values(GUIDES).includes(slug)) return false;
  if (user.role === "admin") return true;
  if (!user.active) return false;
  const ids = activeCohortIds(await loadStudentAccess(user));
  if (ids.length === 0) return false;
  const rows = await db
    .select({ subject: cohorts.subject })
    .from(cohorts)
    .where(inArray(cohorts.id, ids));
  return rows.some((r) => slugForSubject(r.subject) === slug);
}

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".woff2": "font/woff2",
};

/**
 * One guide file, or null. The name is matched against a strict pattern (no
 * slashes, no dot segments) before it touches the disk, and fonts come from
 * the vendored set so the guide makes no third-party request.
 */
export async function readGuideFile(slug: string, file: string) {
  if (!Object.values(GUIDES).includes(slug)) return null;
  if (!/^[A-Za-z0-9-]+\.(html|css|js|woff2)$/.test(file)) return null;
  const ext = extensionOf(file);
  const dir =
    ext === ".woff2"
      ? path.join(process.cwd(), "assets", "fonts", "plus-jakarta-sans")
      : path.join(process.cwd(), "guides", slug);
  try {
    return { body: await readFile(path.join(dir, file)), type: TYPES[ext] };
  } catch {
    return null;
  }
}
