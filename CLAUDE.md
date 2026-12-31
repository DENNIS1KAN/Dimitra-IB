# Lumen (working title) — CLAUDE.md

Road to Success (by Anglou Dimitra; the working title Lumen is retired, SPEC §15.7 #20) is a private study platform for one tutor (Dimitra). Since 2026-12-31 (SPEC §15.7 #29) the product is two interactive Edexcel IGCSE study guides, Chemistry and Biology, in `guides/`: a student logs in, picks a subject, picks a unit and has everything. Every active account opens every guide; one per-student active flag is the access control. Weekly pre-recorded modules (videos, slides, exercises, solutions gated behind a submitted attempt, per-module release dates) stay as an optional extra. No payment features and no payment wording. Scale is 10–30 students, one admin, one tenant; the stack is a boring Next.js (App Router, TypeScript strict) monolith with Postgres + Drizzle, Tailwind + shadcn/ui, and username + password auth (SPEC §9 substitution, no email service). Video and files are **self-hosted**: uploads live on the server's own disk under `storage/` and are served behind the login by `/api/materials`, with a pasted video link allowed as a per-video alternative (SPEC §15.7 #25). No media vendor, no external accounts in any environment.

**Standing rule: SPEC.md is authoritative for scope/behavior, DESIGN.md for visuals; conflicts get flagged, not silently resolved.**

Working rules:

- Build milestones strictly per SPEC.md §10, M1 → M5, one at a time; each milestone's verification checklist must pass (and be confirmed) before the next begins.
- The three gating rules in SPEC.md §5 are the entire business logic; they live in one tested module. Resist adding cases.
- All UI comes from DESIGN.md tokens and recipes — never improvised, never re-inferred from `design/`. Out-of-scope mockup screens are listed there as specced-but-deferred; do not build them.
- Mobile-first: build and check every student screen at 390px before desktop. Desktop variants are responsive layouts of the same routes, not separate pages.
- Screens are the real app wired to the database — no static mockups, no placeholder JSON.
- Study guide content: read `guides/README.md` first. All text is original; never paste third-party notes or past-paper questions. Add exercises at the end of a `practice` list, because progress is saved by position. No em or en dashes. `npm test` checks every question.
- Small commits, one coherent change each. Before declaring a milestone done: typecheck, lint, run tests, then walk the milestone's SPEC.md checklist.
- Ambiguous or tempting to add? Ask, don't assume; state any assumption explicitly.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
