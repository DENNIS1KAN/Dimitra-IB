import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { ProgressBar } from "@/components/rts/core";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { formatDay } from "@/lib/format";
import { progressFor } from "@/lib/guide-progress";
import { isUuid } from "@/lib/validate";

// /admin/guides/[studentId] (SPEC §15.7 #29): what one student has done in the
// study guides, topic by topic, and where they keep going wrong.
export default async function StudentGuideProgress({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  await requireAdmin();
  const { studentId } = await params;
  if (!isUuid(studentId)) notFound();
  const [student] = await db
    .select()
    .from(users)
    .where(and(eq(users.id, studentId), eq(users.role, "student")));
  if (!student) notFound();
  const subjects = await progressFor(student.id);
  const stuck = subjects
    .flatMap((s) => s.units.flatMap((u) => u.topics.map((t) => ({ ...t, subject: s.subject.title }))))
    .filter((t) => t.wrong > 0)
    .sort((a, b) => b.wrong - a.wrong)
    .slice(0, 5);

  return (
    <div className="rts-report">
      <p className="rts-crumb">
        <Link href="/admin/students">Students</Link> /{" "}
        <Link href={`/admin/students?open=${student.id}`}>{student.name}</Link>
      </p>
      <h1>{student.name}, study guides</h1>
      {stuck.length > 0 && (
        <section className="rts-stuck">
          <h2>Worth going over together</h2>
          <ul>
            {stuck.map((t) => (
              <li key={t.subject + t.id}>
                <b>
                  {t.subject} {t.id}, {t.title}
                </b>{" "}
                {t.wrong} exercise{t.wrong === 1 ? "" : "s"} answered wrong and not solved cleanly yet
              </li>
            ))}
          </ul>
        </section>
      )}
      {subjects.map((s) => (
        <section key={s.subject.slug}>
          <div className="rts-report-head">
            <h2>{s.subject.title}</h2>
            <span>
              {s.done} of {s.total} exercises
              {s.updatedAt ? `, last worked on ${formatDay(s.updatedAt)}` : ", not started"}
            </span>
          </div>
          {s.units.map((u) => (
            <details key={u.n} open={u.done > 0}>
              <summary>
                <b>
                  Unit {u.n}: {u.title}
                </b>
                <span>
                  {u.test ? `Test ${u.test.last} of ${u.test.of}, best ${u.test.best}` : "No test yet"}
                  {u.words.known > 0 && `, ${u.words.known} of ${u.words.total} key words`}
                </span>
                <ProgressBar value={u.done} total={u.total} style={{ width: 120 }} />
              </summary>
              <table>
                <thead>
                  <tr>
                    <th>Topic</th>
                    <th>Done</th>
                    <th>Went wrong</th>
                  </tr>
                </thead>
                <tbody>
                  {u.topics.map((t) => (
                    <tr key={t.id}>
                      <td>
                        {t.id} {t.title}
                      </td>
                      <td>
                        {t.done} of {t.total}
                      </td>
                      <td>{t.wrong || ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          ))}
        </section>
      ))}
    </div>
  );
}
