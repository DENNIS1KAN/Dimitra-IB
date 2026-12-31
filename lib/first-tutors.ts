import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";

// How the first tutor accounts exist on a host without a terminal (SPEC §15.7
// #30). FIRST_TUTORS holds one account per line or ";":
//
//   username | Full Name | email | scrypt:{salt}:{hash}
//
// It carries hashes, never passwords (scripts/hash-password.mjs makes one), and
// it is read only while the database has no tutor at all. From then on it does
// nothing, so a changed password or a removed account is never undone.

type NewTutor = Pick<typeof users.$inferInsert, "username" | "name" | "email" | "passwordHash">;

export function parseFirstTutors(raw: string | undefined): NewTutor[] {
  return (raw ?? "").split(/[;\n]/).flatMap((line) => {
    const [username, name, email, passwordHash] = line.split("|").map((s) => s.trim());
    if (!username || !name || !email || !/^scrypt:[0-9a-f]{32}:[0-9a-f]{128}$/.test(passwordHash ?? "")) return [];
    return [{ username: username.toLowerCase(), name, email: email.toLowerCase(), passwordHash }];
  });
}

/** Returns true if it created anyone. */
export async function createFirstTutors(raw = process.env.FIRST_TUTORS): Promise<boolean> {
  const tutors = parseFirstTutors(raw);
  if (tutors.length === 0) return false;
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.role, "admin")).limit(1);
  if (existing) return false;
  const created = await db
    .insert(users)
    .values(tutors.map((t) => ({ ...t, role: "admin" as const })))
    .onConflictDoNothing()
    .returning({ id: users.id });
  return created.length > 0;
}

let settled = false;

/** createFirstTutors, at most once per running server. */
export async function ensureFirstTutors(): Promise<void> {
  if (settled || !process.env.FIRST_TUTORS) return;
  await createFirstTutors();
  settled = true;
}
