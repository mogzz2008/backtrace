# Backtrace

**Don't just mark it wrong. Trace it back to the root.**

Live demo: **https://mogzz2008.github.io/backtrace/** · Built for [ConstructEd 2026](https://constructed-2026.devpost.com/) (LeapOn × Devpost), track: *Understand and Diagnose*.

A quiz tells a learner "6 out of 10". It cannot say *why*. (In 2024, 27% of U.S. 8th graders in public schools were at or above NAEP Proficient in math and 41% were below NAEP Basic: [NCES snapshot](https://nces.ed.gov/nationsreportcard/subject/publications/stt2024/pdf/2024219NP8.pdf). Those numbers say how many fell short, not what each student believes.) Backtrace finds the wrong idea behind the wrong answers.

1. **Answer, then say how sure you are.** Every wrong option in a Backtrace question is a specific, known misconception. A *confident* wrong answer is a held belief. A guess is just a gap.
2. **See the root cause.** Misses are grouped by the idea behind them (for example *whole-number thinking*, which explains why 0.45 > 0.5, 1/8 > 1/5 and 1/2 + 1/3 = 2/5 all feel right) and placed on a **prerequisite map**. Trouble with no troubled prerequisite is the **root**; trouble downstream of it is a **symptom**.
3. **Repair and re-test.** For each wrong idea: *why it feels right*, *where it breaks*, an interactive demo to poke (number lines, a pizza cutter, a live SHA-256, a guess-space calculator), then a fresh re-test question. The map updates as ideas are repaired.
4. **Learning receipt.** A short, anonymous summary a learner can hand to a teacher or tutor.
5. **Class view for teachers** ([class.html](https://mogzz2008.github.io/backtrace/class.html)). Drop a class's receipts in and get one idea to reteach first, the learners who hold it (group A) or likely do (group B), who to check in person instead of labelling, where in the prerequisite map the class breaks, and the three questions to put on the board. It sits next to what a gradebook shows for the same class. Runs in the tab; nothing is uploaded. A *Try a sample class* button loads a clearly labelled simulated class.

Two packs ship: **Fractions & Decimals** (16 questions, 6 misconceptions) and **Cyber Basics** (18 questions, 8 misconceptions) (what a padlock, a VPN, a convincing-looking sender or a symbol-heavy password actually protects; every claim is linked to NIST, CISA, OWASP, FBI IC3, EFF or Mozilla, and audited in docs/SOURCE-AUDIT.md). A teacher can paste their own pack as JSON.

## Run it

No build, no dependencies, no network calls.

```bash
python3 -m http.server 8765      # then open http://localhost:8765/
npm test                          # 30 unit tests: engine + class view (node:test)
node tests/sim-class.js           # simulated class-view evaluation
node tests/sim.js                 # simulated-learner evaluation
python tests/browser.py http://localhost:8765/   # end-to-end browser checks (Playwright + Chrome)
```

## How the diagnosis works

`src/engine.js` is a small pure module.

- Each wrong answer that matches a tagged misconception adds evidence to it, weighted by confidence (guessing 0.4, pretty sure 0.7, certain 1.0).
- Misconceptions roll up into **families** (a shared underlying habit). The family with the most evidence is the **root cause**, and the report says how many wrong answers it explains.
- A concept is **solid**, **shaky** (right but guessed), a **wrong idea** (confident and wrong, tagged), a **gap** (wrong without a pattern or a guess), or **repaired** (re-tested correctly).
- A troubled concept with a troubled prerequisite is a **symptom**; the repair queue starts with the earliest prerequisite problem.
- A misconception is called a **held belief** only if it shows up on **2 or more questions and every one of those answers was rated certain**. Since 16 Dec it also needs the idea to account for at least 40% of the learner's wrong answers, or its family to account for at least 85% of them, which stops overconfident random guessers being labelled (see docs/HELD-BELIEF.md). Anything less is shown as a lead or a likely cause, never an unqualified verdict. (Measured effect in docs/EVALUATION.md: guessers falsely told they hold a belief fell from 29-33% to 2-3%, at the cost of a stricter label.)

## Evaluation (honest version)

See [docs/EVALUATION.md](docs/EVALUATION.md) (also summarised on the live site's *How we know* page). On **simulated** learners with a planted misconception the engine names it 90-99% of the time (a first-wrong-answer baseline gets 63-84%). Random guessers falsely labelled "held belief": 2-3% (29-33% before the two-question rule). Class view on simulated classes: the reteach-first idea is the biggest planted one 81-97% of the time, its "holds it" group contains no random guessers and "likely" 1-4% of them, and its groups beat picking the lowest scorers (docs/class-sim-results.md). The price: the strict "held belief" label is only recovered for 25-27% of planted learners; the top diagnosis is unaffected. All of this is an upper bound, because the simulated learners follow the model the engine assumes and the rule was tuned on the same simulator. **It has not been tested on real students yet**; the pilot protocol (sample sizes, metrics, threats to validity, timeline) is in the same file.

## Safe by design (cyber security angle)

- Everything runs client-side. No accounts, no analytics, no requests. The learning receipt is generated in the browser and contains no name or email.
- Strict Content Security Policy (`default-src 'none'`, scripts and styles from self only).
- Pasted teacher packs are validated against a schema and rendered with `textContent` only, so pack text can never run as script. This is covered by a browser test that pastes `<script>` and `<img onerror>` payloads.

## Writing a pack

A pack is JSON/JS data: `concepts` (with `prereqs`), `families`, `misconceptions` (each with `feels`, `breaks`, `fix`, optional `widget`, and a `retest` question), and `questions` whose wrong options carry `m: "misconceptionId"`. Use **Insert template** in the app's "Teacher?" box for a valid starting point. Each misconception can also list `sources` (label + https URL). Widgets available: `placetable`, `numberline`, `cutter`, `fracadd`, `strips`, `urlbar`, `steps`, `hashdemo`, `guesscalc`, `domainread`.

## AI disclosure

Built with AI coding assistance (Grok Bot). The idea, pack content and design decisions were reviewed and accepted by the author; the tests and the simulation are in the repo and reproduce with the commands above. Pack content is authored from commonly documented misconceptions and has had no expert review yet.

## Files

```
index.html  styles.css
src/engine.js     diagnosis engine (UMD, pure)
src/packs.js      the two built-in packs
src/widgets.js    interactive demos
src/app.js        UI
class.html, src/classcore.js, src/classview.js   teacher class view (pure aggregation + UI)
tests/            engine.test.js, class.test.js, sim.js, sim-robust.js, sim-baselines.js, sim-class.js, browser.py, shots.py
docs/             EVALUATION.md, SOURCE-AUDIT.md, sim-results.md, HELD-BELIEF.md, baseline-comparison.md, ANALYSIS-PLAN.md,
                  ROBUSTNESS.md, sim-robust-results.md, WALKTHROUGH.md, USABILITY-TEST-PLAN.md,
                  class-sim-results.md, PILOT-KIT.md
evidence.html     "How we know" page (summary of docs/EVALUATION.md)
```

## Reference

Ni, Y. & Zhou, Y.-D. (2005). Teaching and learning fraction and rational numbers: The origins and implications of whole number bias. *Educational Psychologist*, 40(1), 27-52. https://doi.org/10.1207/s15326985ep4001_3

MIT licensed. © 2026 Mohammad Hoque.
