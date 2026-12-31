"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { cohorts, enrollments } from "@/db/schema";
import { isUniqueViolation } from "@/lib/db-errors";
import { changeOwnPassword } from "@/lib/account";
import { revokeOtherSessions } from "@/lib/auth";
import { postStudentMessage } from "@/lib/messages";
import { requireStudent } from "@/lib/student";
import { isUuid } from "@/lib/validate";
import type { ComposerState } from "@/components/messages/composer";
import type { PasswordFormState } from "@/components/app/password-form";

/**
 * "Ask to join" (SPEC §15.1): creates a request that Dimitra approves from
 * her home strip or the students drawer. Only LISTED cohorts can be asked
 * for, even by a crafted POST; an existing active/paused/requested row is
 * left untouched.
 */
export async function requestToJoin(formData: FormData) {
  const user = await requireStudent();
  const cohortId = String(formData.get("cohortId") ?? "");
  if (!isUuid(cohortId)) redirect("/app/courses");
  const [cohort] = await db
    .select()
    .from(cohorts)
    .where(and(eq(cohorts.id, cohortId), eq(cohorts.isListed, true)));
  if (!cohort) redirect("/app/courses");

  const [existing] = await db
    .select()
    .from(enrollments)
    .where(and(eq(enrollments.studentId, user.id), eq(enrollments.cohortId, cohort.id)));
  if (!existing) {
    try {
      await db
        .insert(enrollments)
        .values({ studentId: user.id, cohortId: cohort.id, status: "requested" });
    } catch (err) {
      if (!isUniqueViolation(err)) throw err; // double-submit race: the first request stands
    }
  } else if (existing.status === "ended") {
    // A student who left a course may ask to come back.
    await db
      .update(enrollments)
      .set({ status: "requested", requestedAt: new Date(), decidedAt: null })
      .where(eq(enrollments.id, existing.id));
  }
  revalidatePath("/app/courses");
  redirect("/app/courses?ok=requested");
}

/**
 * The student's composer (SPEC §15.4). The thread is derived from the
 * session; lib/messages ignores any student id in the form.
 */
export async function sendMessage(_prev: ComposerState, formData: FormData): Promise<ComposerState> {
  const user = await requireStudent();
  const result = await postStudentMessage(user, formData);
  if (!result.ok) return result;
  revalidatePath("/app/messages");
  return { ok: true, at: Date.now() };
}

/**
 * Change own password (SPEC §15.4): current + new, min 8, the same scrypt
 * path. On success the student's other devices are signed out (§15.7 #11).
 */
export async function changePassword(
  _prev: PasswordFormState,
  formData: FormData,
): Promise<PasswordFormState> {
  const user = await requireStudent();
  const result = await changeOwnPassword(user, formData);
  if (!result.ok) return result;
  await revokeOtherSessions(user.id);
  return { ok: true, at: Date.now() };
}
