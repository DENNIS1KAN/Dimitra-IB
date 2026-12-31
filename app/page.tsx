import type { Metadata } from "next";
import { Button, Wordmark } from "@/components/rts/core";
import { BRAND_NAME, BRAND_SCOPE, CONTACT_EMAIL, TUTOR_NAME, brandFooterLine } from "@/lib/brand";
import { allGuides } from "@/lib/guides";

export const metadata: Metadata = {
  title: `${BRAND_NAME}: ${BRAND_SCOPE} with ${TUTOR_NAME}`,
};

const steps = [
  ["Read", "Short theory in plain words, with the common mistakes marked as you go."],
  ["Try", "Figures you can change: run a titration, bend a shoot towards the light, breed resistant bacteria."],
  ["Practise", "Exercises that explain every wrong answer, and keep the ones you missed for later."],
  ["Test", "A test for each unit, scored by topic, so you know what to go back to."],
];

// Public landing (SPEC §7, rewritten by §15.7 #29): what the platform is, in
// facts that can be checked. Nothing about Dimitra's career or her students'
// results goes here until she has confirmed it (LAUNCH.md).
export default function Landing() {
  const guides = allGuides();
  return (
    <main className="rts-land">
      <section className="lmn-hero rts-land-hero">
        <svg className="lmn-hero-road" viewBox="0 0 1000 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true" fill="none">
          <path
            d="M -40 560 C 240 470, 200 330, 460 300 S 830 250, 1010 130"
            stroke="rgba(255,255,255,0.14)"
            strokeWidth="2.5"
            strokeDasharray="1 12"
            strokeLinecap="round"
          />
        </svg>
        <div className="lmn-wrap">
          <header>
            <Wordmark variant="bar" inverse />
          </header>
          <div className="rts-land-top">
            <div>
              <h1>IGCSE Chemistry and Biology, all in one place</h1>
              <p>
                Theory in plain words, figures you can play with, and exercises that tell you what
                went wrong. Written for the Edexcel specification and for Dimitra&rsquo;s own
                students.
              </p>
              <Button variant="cta" size="lg" href="/login">
                Sign in
              </Button>
            </div>
            <PlantCell />
          </div>
        </div>
      </section>

      <section className="lmn-wrap rts-land-steps">
        <h2>How every topic works</h2>
        <dl>
          {steps.map(([t, d]) => (
            <div key={t}>
              <dt>{t}</dt>
              <dd>{d}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="rts-land-subjects">
        <div className="lmn-wrap">
          <h2>What is inside</h2>
          <div>
            {guides.map((g) => (
              <article key={g.slug}>
                <h3>{g.title}</h3>
                <p>
                  {g.topics} topics and {g.questions} questions
                </p>
                <ol>
                  {g.units.map((u) => (
                    <li key={u.n}>
                      <b>{u.title}</b>
                      <span>{u.sub}</span>
                    </li>
                  ))}
                </ol>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="contact" className="lmn-wrap rts-land-contact">
        <h2>Access by invitation</h2>
        <p>
          {BRAND_NAME} is a private platform for the students of {TUTOR_NAME}. She creates every
          account herself.
        </p>
        {CONTACT_EMAIL && (
          <Button variant="primary" href={`mailto:${CONTACT_EMAIL}`}>
            Write to Dimitra
          </Button>
        )}
      </section>

      <footer className="lmn-footer">
        <div className="lmn-wrap">
          <span>{brandFooterLine()}</span>
        </div>
      </footer>
    </main>
  );
}

/** A still from the Biology guide, topic 2a, in the hero's own colours. */
function PlantCell() {
  const chloroplast = (x: number, y: number, r = 0) => (
    <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${r})`}>
      <ellipse rx="19" ry="11" fill="#00a86b" />
      <path d="M-10-3h20M-10 3h20" stroke="#ffffff" strokeWidth="1.5" />
    </g>
  );
  return (
    <svg viewBox="0 0 340 260" role="img" aria-label="Drawing of a plant cell" className="rts-land-cell">
      <rect x="22" y="18" width="296" height="224" rx="16" fill="rgba(255,255,255,.08)" stroke="#00a86b" strokeWidth="10" />
      <rect x="35" y="31" width="270" height="198" rx="10" fill="none" stroke="#f47d31" strokeWidth="4" />
      <rect x="104" y="84" width="150" height="100" rx="34" fill="rgba(255,255,255,.14)" stroke="#ffffff" strokeWidth="2" />
      <circle cx="74" cy="76" r="24" fill="#ffffff" />
      <circle cx="78" cy="73" r="8" fill="#3b197f" />
      {chloroplast(134, 56)}
      {chloroplast(206, 54, 8)}
      {chloroplast(278, 112, 90)}
      {chloroplast(66, 150, 90)}
      {chloroplast(146, 208)}
      {chloroplast(226, 206, -8)}
    </svg>
  );
}
