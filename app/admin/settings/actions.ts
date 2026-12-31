"use server";

import type { PasswordFormState } from "@/components/app/password-form";
import { changeOwnPassword } from "@/lib/account";
import { requireAdmin } from "@/lib/admin";
import { revokeOtherSessions } from "@/lib/auth";

/** The signed-in tutor's own password (SPEC §15.7 #30), same rules as a student's. */
export async function changeTutorPassword(
  _prev: PasswordFormState,
  formData: FormData,
): Promise<PasswordFormState> {
  const user = await requireAdmin();
  const result = await changeOwnPassword(user, formData);
  if (!result.ok) return result;
  await revokeOtherSessions(user.id);
  return { ok: true, at: Date.now() };
}
