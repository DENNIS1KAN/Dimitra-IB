import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
// Installs the in-memory PGlite BEFORE "@/db" is evaluated (see the helper).
import { migrateTestDb } from "./testing/memory-db";

type User = import("@/db/schema").User;
let g: typeof import("./guides");
let p: typeof import("./guide-progress");
let nav: typeof import("./nav");
let db: Awaited<ReturnType<typeof migrateTestDb>>;
let schema: typeof import("@/db/schema");
const u: Record<string, User> = {};

beforeAll(async () => {
  db = await migrateTestDb();
  g = await import("./guides");
  p = await import("./guide-progress");
  nav = await import("./nav");
  schema = await import("@/db/schema");
  for (const [key, over] of Object.entries({
    dimitra: { role: "admin" as const },
    nikos: {},
    eleni: {},
    paused: { active: false },
  })) {
    [u[key]] = await db
      .insert(schema.users)
      .values({ role: "student", name: key, username: key, passwordHash: "x", email: `${key}@x`, ...over })
      .returning();
  }
});

describe("study guide access (SPEC §15.7 #29)", () => {
  it("opens for the tutor and every active student, enrolled or not", () => {
    for (const slug of g.GUIDES) {
      expect(g.canOpenGuide(u.dimitra, slug)).toBe(true);
      expect(g.canOpenGuide(u.nikos, slug)).toBe(true);
    }
  });
  it("stays shut for a paused student and for unknown subjects", () => {
    expect(g.canOpenGuide(u.paused, "chemistry")).toBe(false);
    expect(g.canOpenGuide(u.dimitra, "physics")).toBe(false);
  });
  it("matches a weekly course to its guide", () => {
    expect(g.guideHref(" Biology ")).toBe("/app/guide/biology/index.html");
    expect(g.guideHref("Mathematics")).toBeNull();
  });
});

describe("study guide files", () => {
  it.each(["chemistry", "biology"])("%s serves every file its page asks for, and has no stray ones", async (slug) => {
    const html = (await g.readGuideFile(slug, "index.html"))!.body.toString("utf8");
    const css = (await g.readGuideFile(slug, "guide.css"))!.body.toString("utf8");
    expect(html).toContain("<!--boot-->");
    const asked = [
      ...[...html.matchAll(/(?:src|href)="([^"#]+)"/g)].map((m) => m[1]),
      ...[...css.matchAll(/url\(([^)]+)\)/g)].map((m) => m[1]),
    ];
    for (const f of asked) expect(await g.readGuideFile(slug, f), f).not.toBeNull();
    for (const dir of [slug, "shared"]) {
      const onDisk = await readdir(path.join(process.cwd(), "guides", dir));
      for (const f of onDisk) if (f !== "index.html") expect(asked, f).toContain(f);
    }
  });
  it.each(["../../.env", "..%2f.env", "unit-1.js/../../../package.json", ".env", "package.json", "nope.js", ""])(
    "refuses %j",
    async (name) => {
      expect(await g.readGuideFile("chemistry", name)).toBeNull();
    },
  );
  it("makes no third-party request, and uses no em or en dash", async () => {
    for (const dir of ["chemistry", "biology", "shared"]) {
      for (const f of await readdir(path.join(process.cwd(), "guides", dir))) {
        const text = await readFile(path.join(process.cwd(), "guides", dir, f), "utf8");
        const urls = (text.match(/https?:\/\/[^\s"'`)]+/g) ?? []).filter((x) => !x.startsWith("http://www.w3.org/"));
        expect(urls, f).toEqual([]);
        expect(text, f).not.toMatch(/[\u2013\u2014]/);
      }
    }
  });
});

describe.each(["chemistry", "biology"] as const)("the %s content", (slug) => {
  type Q = {
    p: string;
    o?: [string, string?, unknown?][];
    a?: number;
    t?: string;
    cats?: string[];
    sort?: [string, string][];
    ord?: string[];
    st?: number[];
    s?: string[];
    ok?: string;
  };
  const load = () => {
    const units = g.readGuideContent(slug).units;
    const taught = units.flatMap((x) =>
      x.topics.flatMap((t) => [...t.sections.flatMap((s) => s.q ?? []), ...t.practice]),
    ) as unknown as Q[];
    return { units, taught, tests: units.flatMap((x) => x.test) as unknown as Q[] };
  };

  it("has one right answer per question and a reason for every wrong one", () => {
    const { taught, tests } = load();
    for (const q of [...taught, ...tests]) {
      if (q.o) expect(q.o.filter((x) => x[2]).length, q.p).toBe(1);
      if (!q.s) expect(q.ok, q.p).toBeTruthy();
    }
    for (const q of taught) if (q.o) for (const x of q.o) if (!x[2]) expect(x[1], `${q.p} / ${x[0]}`).toBeTruthy();
  });
  it("has sortable categories, real orders, and marks that add up", () => {
    for (const q of load().taught) {
      if (q.sort) {
        expect(new Set(q.sort.map((x) => x[1])), q.p).toEqual(new Set(q.cats));
      }
      if (q.ord) {
        expect([...q.st!].sort((a, b) => a - b), q.p).toEqual(q.ord.map((_, i) => i));
        expect(q.st, q.p).not.toEqual(q.ord.map((_, i) => i));
      }
      if (q.s) expect(Number(/\((\d+) marks?\)/.exec(q.p)?.[1]), q.p).toBe(q.s.length);
    }
  });
  it("tests and teaches every topic, and names its specification points", () => {
    for (const x of load().units) {
      for (const t of x.topics) {
        expect(t.id.startsWith(String(x.n)), t.id).toBe(true);
        expect(t.spec, t.id).toBeTruthy();
        expect(t.practice.length, t.id).toBeGreaterThanOrEqual(5);
        expect((x.test as unknown as { t: string }[]).some((q) => q.t === t.id), t.id).toBe(true);
      }
      expect(new Set(x.words.map((w) => w[0])).size).toBe(x.words.length);
    }
  });
  it("only places figures that exist", async () => {
    const dir = path.join(process.cwd(), "guides", slug);
    const drawn = new Set<string>();
    for (const f of (await readdir(dir)).filter((n) => n.startsWith("widgets-"))) {
      for (const m of (await readFile(path.join(dir, f), "utf8")).matchAll(/\bW\.([a-z0-9A-Z]+)=/g)) drawn.add(m[1]);
    }
    const used = new Set(["hero"]);
    for (const f of (await readdir(dir)).filter((n) => n.startsWith("unit-"))) {
      for (const m of (await readFile(path.join(dir, f), "utf8")).matchAll(/\bwd\('([^']+)'\)/g)) used.add(m[1]);
    }
    expect([...used].sort()).toEqual([...drawn].sort());
  });
});

describe("study guide progress", () => {
  it("merges key by key, so two devices never undo each other", async () => {
    expect(await p.saveProgress(u.nikos, "chemistry", { "1ap0": 1, "x1ap1": 2, last: "1a" })).toBe(true);
    expect(await p.saveProgress(u.nikos, "chemistry", { "1ap1": 1, "x1ap1": null, last: "1b" })).toBe(true);
    expect(await p.loadProgress(u.nikos.id, "chemistry")).toEqual({ "1ap0": 1, "1ap1": 1, last: "1b" });
    expect(await p.loadProgress(u.nikos.id, "biology")).toEqual({});
    expect(await p.loadProgress(u.eleni.id, "chemistry")).toEqual({});
  });
  it("refuses a paused student and an unknown subject", async () => {
    expect(await p.saveProgress(u.paused, "chemistry", { "1ap0": 1 })).toBe(false);
    expect(await p.saveProgress(u.nikos, "physics", { "1ap0": 1 })).toBe(false);
  });
  it("accepts what the guide sends and nothing else", () => {
    const ok = {
      "2fp3": 1,
      x2fp3: 4,
      "2fp4": { t: "Because </script> it is", k: [0, 2] },
      test2: { k: 12, n: 16, best: 14, tries: 2, weak: ["2a"], at: "2026-12-31" },
      w2: ["Acid"],
      last: "2f",
      "1ap0": null,
    };
    expect(p.parsePatch(ok)).toEqual(ok);
    for (const bad of [
      null,
      [],
      "x",
      { "<b>": 1 },
      { "1ap0": -1 },
      { "1ap0": { t: "x".repeat(3001), k: [] } },
      { last: "a very long value" },
      { test: { k: 1, n: 0, best: 1 } },
    ]) {
      expect(p.parsePatch(bad), JSON.stringify(bad)?.slice(0, 40)).toBeNull();
    }
  });
  it("adds up units, tests and mistakes for the home and the tutor", async () => {
    await p.saveProgress(u.eleni, "biology", {
      "1ap0": 1,
      "1ap1": 1,
      x1bp0: 3,
      "9zp0": 1,
      test: { k: 6, n: 8, best: 7, tries: 2 },
      w1: ["Organism"],
      last: "1b",
    });
    const [chem, bio] = await p.progressFor(u.eleni.id);
    expect(chem.done).toBe(0);
    expect(chem.last).toBeNull();
    expect(bio.done).toBe(2);
    expect(bio.wrong).toBe(1);
    expect(bio.last?.title).toBe("Variety of living organisms");
    expect(bio.units[0].test).toEqual({ last: 6, best: 7, of: 8, tries: 2 });
    expect(bio.units[0].words.known).toBe(1);
    expect((await p.progressByUser()).get(u.eleni.id)![1].done).toBe(2);
  });
});

describe("the student's bar", () => {
  it("shows weekly lessons only when there are some", async () => {
    expect((await nav.studentNavItems(u.nikos)).map((i) => i.label)).toEqual(["Learn", "Messages"]);
    const [c] = await db
      .insert(schema.cohorts)
      .values({ name: "Chemistry 2027", subject: "Chemistry", level: "IGCSE", examYear: 2027 })
      .returning();
    await db.insert(schema.enrollments).values({ studentId: u.nikos.id, cohortId: c.id, status: "active" });
    expect((await nav.studentNavItems(u.nikos)).map((i) => i.label)).toEqual([
      "Learn",
      "Messages",
      "Lessons",
      "Schedule",
    ]);
  });
});
