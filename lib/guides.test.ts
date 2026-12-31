import { readdir } from "node:fs/promises";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
// Installs the in-memory PGlite BEFORE "@/db" is evaluated (see the helper).
import { migrateTestDb } from "./testing/memory-db";

type User = import("@/db/schema").User;
let g: typeof import("./guides");
const u: Record<string, User> = {};

beforeAll(async () => {
  const db = await migrateTestDb();
  g = await import("./guides");
  const { cohorts, users, enrollments } = await import("@/db/schema");
  const [chem, maths] = await db
    .insert(cohorts)
    .values([
      { name: "Chemistry HL 2027", subject: "Chemistry", level: "HL", examYear: 2027 },
      { name: "Mathematics SL 2027", subject: "Mathematics", level: "SL", examYear: 2027 },
    ])
    .returning();
  const make = async (
    key: string,
    over: Partial<User>,
    cohortId?: string,
    status: "active" | "paused" | "requested" | "ended" = "active",
  ) => {
    const [row] = await db
      .insert(users)
      .values({ role: "student", name: key, username: key, passwordHash: "x", email: `${key}@x`, ...over })
      .returning();
    if (cohortId) await db.insert(enrollments).values({ studentId: row.id, cohortId, status });
    u[key] = row;
  };
  await make("dimitra", { role: "admin" });
  await make("nikos", {}, chem.id);
  await make("paused", { active: false }, chem.id);
  await make("asked", {}, chem.id, "requested");
  await make("ended", {}, chem.id, "ended");
  await make("maths", {}, maths.id);
  await make("nobody", {});
});

describe("study guide access (SPEC §15.7 #28)", () => {
  it("opens for the tutor and for active students of the subject", async () => {
    expect(await g.canOpenGuide(u.dimitra, "chemistry")).toBe(true);
    expect(await g.canOpenGuide(u.nikos, "chemistry")).toBe(true);
  });
  it.each(["paused", "asked", "ended", "maths", "nobody"])("stays shut for: %s", async (who) => {
    expect(await g.canOpenGuide(u[who], "chemistry")).toBe(false);
  });
  it("knows only the guides that exist", async () => {
    expect(await g.canOpenGuide(u.dimitra, "physics")).toBe(false);
    expect(g.guideHref(" chemistry ")).toBe("/app/guide/chemistry/index.html");
    expect(g.guideHref("Mathematics")).toBeNull();
  });
});

describe("study guide files", () => {
  it("serves every file the page asks for", async () => {
    const page = await g.readGuideFile("chemistry", "index.html");
    const html = page!.body.toString("utf8");
    const css = (await g.readGuideFile("chemistry", "guide.css"))!.body.toString("utf8");
    const asked = [
      ...[...html.matchAll(/(?:src|href)="([^"#]+)"/g)].map((m) => m[1]),
      ...[...css.matchAll(/url\(([^)]+)\)/g)].map((m) => m[1]),
    ];
    expect(asked.length).toBeGreaterThan(10);
    for (const f of asked) expect(await g.readGuideFile("chemistry", f), f).not.toBeNull();
    const onDisk = await readdir(path.join(process.cwd(), "guides", "chemistry"));
    for (const f of onDisk) if (f !== "index.html") expect(asked, f).toContain(f);
  });
  it.each(["../../.env", "..%2f.env", "unit-1.js/../../../package.json", ".env", "package.json", "nope.js", ""])(
    "refuses %j",
    async (name) => {
      expect(await g.readGuideFile("chemistry", name)).toBeNull();
    },
  );
  it("makes no third-party request", async () => {
    const dir = await readdir(path.join(process.cwd(), "guides", "chemistry"));
    for (const f of dir) {
      const text = (await g.readGuideFile("chemistry", f))!.body.toString("utf8");
      const urls = (text.match(/https?:\/\/[^\s"'`)]+/g) ?? []).filter((x) => !x.startsWith("http://www.w3.org/"));
      expect(urls, f).toEqual([]);
    }
  });
});
