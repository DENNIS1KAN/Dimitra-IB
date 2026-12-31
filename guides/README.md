# Study guides

One folder per subject. Plain browser scripts with no build step, served behind the login by
`app/app/guide/[slug]/[file]/route.ts` (SPEC §15.7 #28, #29).

| File | What it holds |
|---|---|
| `shared/engine.js` | pages, questions, key words, bank, tests, saved progress |
| `shared/kit.js` | tools for figures: tap diagram, step sequence, sliders, canvas loop |
| `shared/guide.css` | all styles, light and dark |
| `<subject>/subject.js` | title, front page text, footer |
| `<subject>/unit-N.js` | **the teaching content.** Corrections go here. A long unit continues in `unit-Nb.js` |
| `<subject>/widgets-N.js` | the interactive figures |
| `<subject>/index.html` | loads the files above |

## Correcting content

Each exercise carries a label such as "2d, exercise 4": unit 2, topic d, the fourth entry of
`practice`. Add new exercises at the **end** of a `practice` list, because saved progress is
stored by position.

| Kind of question | Shape |
|---|---|
| Multiple choice | `{p, o:[[option, why it is wrong], [option, '', 1]], ok}` |
| Number | `{p, a:21, u:'%', tol?, ok, hint, trap:[[wrong value, message]]}` |
| Gaps | `{p, t:'text with {answer|other answer}', w?:gap width, ok, hint}` |
| Sorting | `{p, cats:[...], sort:[[item, category]], ok}` |
| Ordering | `{p, ord:[steps in the right order], st:[start order], ok}` |
| Written | `{p:'... (3 marks)', s:[three marking points]}` |

`ok` is the explanation after a right answer. Test questions have a topic id `t` and no reasons.
`npm test` checks every question for a single right answer, a reason for every wrong one, and
marks that match the marking points.

## Adding a subject

Copy a folder, change `subject.js`, and add the slug to `GUIDES` in `lib/guides.ts`.
