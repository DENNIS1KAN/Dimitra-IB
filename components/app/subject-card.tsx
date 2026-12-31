import { Icon, ProgressBar } from "@/components/rts/core";
import type { SubjectProgress } from "@/lib/guide-progress";
import { guideUrl } from "@/lib/guides";

/**
 * One subject on the home (SPEC §15.7 #29): its units, each a direct way in.
 * Plain <a> elements: a guide is its own document, not a route the client
 * router can render.
 */
export function SubjectCard({ progress }: { progress: SubjectProgress }) {
  const { subject, units, done, total, wrong } = progress;
  return (
    <section className={`rts-subject is-${subject.slug}`} aria-labelledby={`s-${subject.slug}`}>
      <a className="rts-subject-head" href={guideUrl(subject.slug)}>
        <span>
          <h2 id={`s-${subject.slug}`}>{subject.title}</h2>
          <span className="rts-subject-meta">
            {subject.level}, {subject.topics} topics, {subject.exercises} exercises
          </span>
        </span>
        <Icon name="arrow_right" size={22} strokeWidth={2.4} />
      </a>
      <ol className="rts-units">
        {units.map((u) => (
          <li key={u.n}>
            <a href={guideUrl(subject.slug, `u${u.n}`)}>
              <span className="rts-unit-n">{u.n}</span>
              <span className="rts-unit-t">
                <b>{u.title}</b>
                <small>
                  {u.done} of {u.total} exercises
                  {u.test && `, test ${u.test.best} of ${u.test.of}`}
                </small>
                <ProgressBar value={u.done} total={u.total} style={{ marginTop: 7 }} />
              </span>
            </a>
          </li>
        ))}
      </ol>
      <p className="rts-subject-foot">
        <a href={guideUrl(subject.slug, "bank")}>Exercise bank</a>
        <span>
          {done} of {total} done
          {wrong > 0 && `, ${wrong} to try again`}
        </span>
      </p>
    </section>
  );
}
