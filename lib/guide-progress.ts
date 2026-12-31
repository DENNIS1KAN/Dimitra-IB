import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { guideProgress, type User } from "@/db/schema";
import { allGuides, canOpenGuide, type GuideSlug, type GuideSubject } from "./guides";

// What a person has done in a guide (SPEC §15.7 #29). The keys are the guide's
// own (guides/shared/engine.js): "2fp3" is topic 2f, fourth exercise; "x2fp3"
// how often it went wrong; "test2" the unit 2 test; "w2" the key words known;
// "last" the topic opened last.

export type ProgressData = Record<string, unknown>;

const testResult = z.object({
  k: z.number().int().min(0).max(200),
  n: z.number().int().min(1).max(200),
  best: z.number().int().min(0).max(200),
  tries: z.number().int().min(0).max(9999).optional(),
  weak: z.array(z.string().max(4)).max(40).optional(),
  at: z.string().max(10).optional(),
});
const written = z.object({ t: z.string().max(3000), k: z.array(z.number().int().min(0).max(20)).max(20) });
const value = z.union([
  z.null(),
  z.number().int().min(0).max(9999),
  z.string().max(8),
  z.array(z.string().max(80)).max(120),
  testResult,
  written,
]);
const patchSchema = z
  .record(z.string().regex(/^[a-z0-9_]{1,12}$/), value)
  .refine((p) => Object.keys(p).length <= 2000);

export const parsePatch = (input: unknown): ProgressData | null => {
  const r = patchSchema.safeParse(input);
  return r.success ? r.data : null;
};

export async function loadProgress(userId: string, subject: GuideSlug): Promise<ProgressData> {
  const [row] = await db
    .select({ data: guideProgress.data })
    .from(guideProgress)
    .where(and(eq(guideProgress.userId, userId), eq(guideProgress.subject, subject)));
  return row?.data ?? {};
}

/**
 * Merges changed keys into the saved map; a null removes its key. One
 * statement, so two open devices each add what they know and neither undoes
 * the other. Returns false when this person may not use this guide.
 */
export async function saveProgress(user: User, subject: string, patch: ProgressData): Promise<boolean> {
  if (!canOpenGuide(user, subject)) return false;
  const added = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== null));
  await db
    .insert(guideProgress)
    .values({ userId: user.id, subject, data: added })
    .onConflictDoUpdate({
      target: [guideProgress.userId, guideProgress.subject],
      set: {
        data: sql`jsonb_strip_nulls(${guideProgress.data} || ${JSON.stringify(patch)}::jsonb)`,
        updatedAt: new Date(),
      },
    });
  return true;
}

// --- reading it back -------------------------------------------------------

export type TopicProgress = { id: string; title: string; done: number; total: number; wrong: number };
export type UnitProgress = {
  n: number;
  title: string;
  done: number;
  total: number;
  topics: TopicProgress[];
  test: { last: number; best: number; of: number; tries: number } | null;
  words: { known: number; total: number };
};
export type SubjectProgress = {
  subject: GuideSubject;
  units: UnitProgress[];
  done: number;
  total: number;
  /** Exercises answered wrong and not yet solved cleanly. */
  wrong: number;
  last: { id: string; title: string } | null;
  updatedAt: Date | null;
};

export function summarise(subject: GuideSubject, data: ProgressData, updatedAt: Date | null = null): SubjectProgress {
  const units = subject.units.map((u): UnitProgress => {
    const topics = u.topics.map((t) => {
      const ids = Array.from({ length: t.exercises }, (_, i) => `${t.id}p${i}`);
      return {
        id: t.id,
        title: t.title,
        total: t.exercises,
        done: ids.filter((id) => data[id]).length,
        wrong: ids.filter((id) => data[`x${id}`]).length,
      };
    });
    const test = testResult.safeParse(data[u.n === 1 ? "test" : `test${u.n}`]);
    const known = data[`w${u.n}`];
    return {
      n: u.n,
      title: u.title,
      topics,
      done: topics.reduce((n, t) => n + t.done, 0),
      total: u.exercises,
      test: test.success
        ? { last: test.data.k, best: test.data.best, of: test.data.n, tries: test.data.tries ?? 1 }
        : null,
      words: { known: Array.isArray(known) ? Math.min(known.length, u.words) : 0, total: u.words },
    };
  });
  const last = subject.units.flatMap((u) => u.topics).find((t) => t.id === data.last);
  return {
    subject,
    units,
    done: units.reduce((n, u) => n + u.done, 0),
    total: subject.exercises,
    wrong: units.reduce((n, u) => n + u.topics.reduce((m, t) => m + t.wrong, 0), 0),
    last: last ? { id: last.id, title: last.title } : null,
    updatedAt,
  };
}

/** Every subject for one person, started or not. */
export async function progressFor(userId: string): Promise<SubjectProgress[]> {
  const rows = await db.select().from(guideProgress).where(eq(guideProgress.userId, userId));
  return allGuides().map((g) => {
    const row = rows.find((r) => r.subject === g.slug);
    return summarise(g, row?.data ?? {}, row?.updatedAt ?? null);
  });
}

/** The same for everyone at once, for the tutor's lists. */
export async function progressByUser(): Promise<Map<string, SubjectProgress[]>> {
  const rows = await db.select().from(guideProgress);
  const guides = allGuides();
  const out = new Map<string, SubjectProgress[]>();
  for (const id of new Set(rows.map((r) => r.userId))) {
    out.set(
      id,
      guides.map((g) => {
        const row = rows.find((r) => r.userId === id && r.subject === g.slug);
        return summarise(g, row?.data ?? {}, row?.updatedAt ?? null);
      }),
    );
  }
  return out;
}
