import Link from "next/link";
import { SubjectCard } from "@/components/app/subject-card";
import { Button } from "@/components/rts/core";
import { progressFor } from "@/lib/guide-progress";
import { guideUrl } from "@/lib/guides";
import { studentHome } from "@/lib/queries";
import { requireStudent } from "@/lib/student";

// /app, the home, is Learn (SPEC §15.7 #29): carry on where you stopped, or
// pick a subject and a unit. Everything is open to every active account.
export default async function LearnPage() {
  const user = await requireStudent();
  const [subjects, { courses }] = await Promise.all([progressFor(user.id), studentHome(user)]);
  const latest = subjects
    .filter((s) => s.last && s.updatedAt)
    .sort((a, b) => b.updatedAt!.getTime() - a.updatedAt!.getTime())[0];
  const weekly = courses.filter((c) => !c.paused && c.newThisWeek);

  return (
    <main className="rts-learn">
      <h1>Hello, {user.name.trim().split(/\s+/)[0]}</h1>
      {latest?.last ? (
        <section className="rts-continue" aria-label="Continue">
          <div>
            <p>
              {latest.subject.title}, topic {latest.last.id}
            </p>
            <h2>{latest.last.title}</h2>
          </div>
          <Button variant="cta" href={guideUrl(latest.subject.slug, latest.last.id)}>
            Continue
          </Button>
        </section>
      ) : (
        <p className="rts-lead">
          Pick a subject, then a unit. Every topic has theory, something to try, and practice that
          tells you what went wrong.
        </p>
      )}

      {weekly.map((c) => (
        <p key={c.cohort.id} className="rts-weekly">
          <b>{c.cohort.name}:</b> new this week, {c.newThisWeek}.{" "}
          <Link href={`/app/courses/${c.cohort.id}`}>Open the lesson</Link>
        </p>
      ))}

      <div className="rts-subjects">
        {subjects.map((s) => (
          <SubjectCard key={s.subject.slug} progress={s} />
        ))}
      </div>
    </main>
  );
}
