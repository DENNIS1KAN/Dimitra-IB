import "server-only";
import { readdirSync, readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { createContext, runInContext } from "node:vm";
import type { User } from "@/db/schema";
import { extensionOf } from "./content-type";

// Study guides (SPEC §15.7 #28, #29): self-contained lessons kept in
// guides/<slug>/ and served behind the login by /app/guide/[slug]/[file].
// Dimitra's corrections are edits to guides/<slug>/unit-N.js (guides/README.md).

/** The subjects, in the order students see them. */
export const GUIDES = ["chemistry", "biology"] as const;
export type GuideSlug = (typeof GUIDES)[number];

export const isGuide = (slug: string): slug is GuideSlug =>
  (GUIDES as readonly string[]).includes(slug);

/** Opens a guide, optionally on one of its pages: "u2", "2f", "t2", "bank". */
export const guideUrl = (slug: GuideSlug, page?: string) =>
  `/app/guide/${slug}/index.html${page ? `#${page}` : ""}`;

/** The guide for a weekly course, matched on cohorts.subject (free text), or null. */
export function guideHref(subject: string): string | null {
  const slug = subject.trim().toLowerCase();
  return isGuide(slug) ? guideUrl(slug) : null;
}

/** Everyone with an active account has every guide. Rule 3 and nothing else. */
export const canOpenGuide = (user: User, slug: string): slug is GuideSlug =>
  isGuide(slug) && (user.role === "admin" || user.active);

// --- the table of contents, read from the content files themselves ---------

export type GuideTopic = { id: string; title: string; sub: string; exercises: number };
export type GuideUnit = {
  n: number;
  title: string;
  sub: string;
  topics: GuideTopic[];
  exercises: number;
  testLength: number;
  words: number;
};
export type GuideSubject = {
  slug: GuideSlug;
  title: string;
  level: string;
  units: GuideUnit[];
  topics: number;
  exercises: number;
  questions: number;
};

type RawQuestion = { p: string; [key: string]: unknown };
export type RawUnit = {
  n: number;
  title: string;
  sub: string;
  topics: {
    id: string;
    title: string;
    sub: string;
    spec?: string;
    sections: { h?: string; html: string; q?: RawQuestion[] }[];
    practice: RawQuestion[];
  }[];
  words: [string, string][];
  formulaGaps: RawQuestion[];
  test: RawQuestion[];
};

const guidesRoot = () => path.join(process.cwd(), "guides");

/**
 * Runs a guide's content files against a stand-in for the browser engine and
 * returns what they register. The files are ours and ship with the app; this
 * keeps titles and counts in one place instead of a second list to maintain.
 */
export function readGuideContent(slug: GuideSlug): { title: string; level: string; units: RawUnit[] } {
  const dir = path.join(guidesRoot(), slug);
  const units: RawUnit[] = [];
  let subject = { title: slug as string, level: "" };
  const text = () => "";
  const sandbox = createContext({
    RTS: {
      t: { slip: text, ex: text, wd: (w: string) => `<div data-w="${w}"></div>`, two: (a: string, b: string) => a + b, tb: text },
      subject: (s: typeof subject) => (subject = s),
      unit: (u: RawUnit) => units.push(u),
      more: (n: number, topics: RawUnit["topics"]) => units.find((u) => u.n === n)?.topics.push(...topics),
    },
  });
  const files = readdirSync(dir).filter((f) => f === "subject.js" || /^unit-\d+b?\.js$/.test(f)).sort();
  for (const f of files) runInContext(readFileSync(path.join(dir, f), "utf8"), sandbox, { filename: f });
  units.sort((a, b) => a.n - b.n);
  return { title: subject.title, level: subject.level, units };
}

const cache = new Map<GuideSlug, GuideSubject>();

export function guideSubject(slug: GuideSlug): GuideSubject {
  const hit = cache.get(slug);
  if (hit && process.env.NODE_ENV === "production") return hit;
  const raw = readGuideContent(slug);
  const units: GuideUnit[] = raw.units.map((u) => {
    const topics = u.topics.map((t) => ({
      id: t.id,
      title: t.title,
      sub: t.sub,
      exercises: t.practice.length,
    }));
    return {
      n: u.n,
      title: u.title,
      sub: u.sub,
      topics,
      exercises: topics.reduce((n, t) => n + t.exercises, 0),
      testLength: u.test.length,
      words: u.words.length,
    };
  });
  const quick = raw.units.flatMap((u) => u.topics.flatMap((t) => t.sections.flatMap((s) => s.q ?? [])));
  const exercises = units.reduce((n, u) => n + u.exercises, 0);
  const subject: GuideSubject = {
    slug,
    title: raw.title,
    level: raw.level,
    units,
    topics: units.reduce((n, u) => n + u.topics.length, 0),
    exercises,
    questions:
      exercises +
      quick.length +
      raw.units.reduce((n, u) => n + u.test.length + u.formulaGaps.length, 0),
  };
  cache.set(slug, subject);
  return subject;
}

export const allGuides = () => GUIDES.map(guideSubject);

// --- the files -------------------------------------------------------------

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".woff2": "font/woff2",
};

/**
 * One guide file, or null. The name is matched against a strict pattern (no
 * slashes, no dot segments) before it touches the disk. A file is looked for
 * in the subject's folder, then in guides/shared; fonts come from the vendored
 * set, so the guide makes no third-party request.
 */
export async function readGuideFile(slug: string, file: string) {
  if (!isGuide(slug)) return null;
  if (!/^[A-Za-z0-9-]+\.(html|css|js|woff2)$/.test(file)) return null;
  const ext = extensionOf(file);
  const dirs =
    ext === ".woff2"
      ? [path.join(process.cwd(), "assets", "fonts", "plus-jakarta-sans")]
      : [path.join(guidesRoot(), slug), path.join(guidesRoot(), "shared")];
  for (const dir of dirs) {
    try {
      return { body: await readFile(path.join(dir, file)), type: TYPES[ext] };
    } catch {
      // try the next folder
    }
  }
  return null;
}
