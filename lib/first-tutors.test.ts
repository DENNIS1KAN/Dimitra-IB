import { readFile, readdir } from "node:fs/promises";
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./password";
import { migrateTestDb } from "./testing/memory-db";

type Schema = typeof import("@/db/schema");
let t: typeof import("./first-tutors");
let schema: Schema;
let db: Awaited<ReturnType<typeof migrateTestDb>>;

const hash = hashPassword("a-first-password");
const RAW = `Dimitra | Anglou Dimitra | D@example.com | ${hash}; dimosthenis|Dimosthenis|k@example.com|${hash}\n`;
const all = () => db.select().from(schema.users).orderBy(schema.users.username);

beforeAll(async () => {
  db = await migrateTestDb();
  t = await import("./first-tutors");
  schema = await import("@/db/schema");
}, 30_000);

describe("first tutor accounts (SPEC §15.7 #30)", () => {
  it("skips anything that is not four fields with a real hash", () => {
    expect(t.parseFirstTutors(undefined)).toEqual([]);
    expect(t.parseFirstTutors("dimitra|Dimitra|d@x|plain-password; |x|y|z;;")).toEqual([]);
    expect(t.parseFirstTutors(RAW).map((u) => u.username)).toEqual(["dimitra", "dimosthenis"]);
  });

  it("does nothing without the setting", async () => {
    expect(await t.createFirstTutors("")).toBe(false);
    expect(await all()).toHaveLength(0);
  });

  it("creates the tutors in an empty database, able to sign in", async () => {
    expect(await t.createFirstTutors(RAW)).toBe(true);
    const rows = await all();
    expect(rows.map((u) => [u.username, u.role, u.email])).toEqual([
      ["dimitra", "admin", "d@example.com"],
      ["dimosthenis", "admin", "k@example.com"],
    ]);
    expect(verifyPassword("a-first-password", rows[0].passwordHash)).toBe(true);
  });

  it("never acts again once a tutor exists", async () => {
    await db.delete(schema.users).where(eq(schema.users.username, "dimosthenis"));
    expect(await t.createFirstTutors(RAW)).toBe(false);
    expect(await all()).toHaveLength(1);
  });
});

describe("Netlify's copy of the migrations", () => {
  it("is the same as db/migrations", async () => {
    const sql = async (dir: string) => {
      const names = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
      return Promise.all(names.map(async (f) => [f, await readFile(`${dir}/${f}`, "utf8")]));
    };
    expect(await sql("netlify/database/migrations")).toEqual(await sql("db/migrations"));
  });
});
