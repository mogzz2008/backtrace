# Backtrace

**Don't just mark it wrong. Trace it back to the root.**

Live demo: **https://mogzz2008.github.io/backtrace/** · Built for [ConstructEd 2026](https://constructed-2026.devpost.com/) (LeapOn × Devpost), track: *Understand and Diagnose*.

A quiz tells a learner "6 out of 10". It cannot say *why*. (In 2024, 27% of U.S. 8th graders in public schools were at or above NAEP Proficient in math and 41% were below NAEP Basic: [NCES snapshot](https://nces.ed.gov/nationsreportcard/subject/publications/stt2024/pdf/2024219NP8.pdf). Those numbers say how many fell short, not what each student believes.) Backtrace finds the wrong idea behind the wrong answers.

1. **Answer, then say how sure you are.** Every wrong option in a Backtrace question is a specific, known misconception. A *confident* wrong answer is a held belief. A guess is just a gap.
2. **See the root cause.** Misses are grouped by the idea behind them (for example *whole-number thinking*, which explains why 0.45 > 0.5, 1/8 > 1/5 and 1/2 + 1/3 = 2/5 all feel right) and placed on a **prerequisite map**. Trouble with no troubled prerequisite is the **root**; trouble downstream of it is a **symptom**.
3. **Repair and re-test.** For each wrong idea: *why it feels right*, *where it breaks*, an interactive demo to poke (number lines, a pizza cutter, a live SHA-256, a guess-space calculator), then a fresh re-test question. The map updates as ideas are repaired.
4. **Learning receipt.** A short, anonymous summary a learner can hand to a teacher or tutor.

Two packs ship: **Fractions & Decimals** (any learner) and **Cyber Basics** (what a padlock, a VPN or a symbol-heavy password actually protects). A teacher can paste their own pack as JSON.

## Run it

No build, no dependencies, no network calls.

```bash
python3 -m http.server 8765      # then open http://localhost:8765/
npm test                          # 16 engine tests (node:test)
node tests/sim.js                 # simulated-learner evaluation
python tests/browser.py http://localhost:8765/   # end-to-end browser checks (Playwright + Chrome)
```

## How the diagnosis works

`src/engine.js` is a small pure module.

- Each wrong answer that matches a tagged misconception adds evidence to it, weighted by confidence (guessing 0.4, pretty sure 0.7, certain 1.0).
- Misconceptions roll up into **families** (a shared underlying habit). The family with the most evidence is the **root cause**, and the report says how many wrong answers it explains.
- A concept is **solid**, **shaky** (right but guessed), a **wrong idea** (confident and wrong, tagged), a **gap** (wrong without a pattern or a guess), or **repaired** (re-tested correctly).
- A troubled concept with a troubled prerequisite is a **symptom**; the repair queue starts with the earliest prerequisite problem.
- Where only one question points to a family, the app says it is a lead, not a verdict.

## Evaluation (honest version)

See [docs/EVALUATION.md](docs/EVALUATION.md). In short: on **simulated** learners with planted misconceptions the engine recovers the planted idea 86-97% of the time (a first-wrong-answer baseline gets 69-84%). That is an upper bound, because the simulated learners follow the model the engine assumes. **It has not been tested on real students yet**; the pilot plan is in the same file.

## Safe by design (cyber security angle)

- Everything runs client-side. No accounts, no analytics, no requests. The learning receipt is generated in the browser and contains no name or email.
- Strict Content Security Policy (`default-src 'none'`, scripts and styles from self only).
- Pasted teacher packs are validated against a schema and rendered with `textContent` only, so pack text can never run as script. This is covered by a browser test that pastes `<script>` and `<img onerror>` payloads.

## Writing a pack

A pack is JSON/JS data: `concepts` (with `prereqs`), `families`, `misconceptions` (each with `feels`, `breaks`, `fix`, optional `widget`, and a `retest` question), and `questions` whose wrong options carry `m: "misconceptionId"`. Use **Insert template** in the app's "Teacher?" box for a valid starting point. Widgets available: `placetable`, `numberline`, `cutter`, `fracadd`, `strips`, `urlbar`, `steps`, `hashdemo`, `guesscalc`.

## AI disclosure

Built with AI coding assistance (Grok Bot). The idea, pack content and design decisions were reviewed and accepted by the author; all tests and the simulation were run and read by the author before submission. Pack content is authored from commonly documented misconceptions and has had no expert review yet.

## Files

```
index.html  styles.css
src/engine.js     diagnosis engine (UMD, pure)
src/packs.js      the two built-in packs
src/widgets.js    interactive demos
src/app.js        UI
tests/            engine.test.js, sim.js, browser.py, shots.py
docs/             EVALUATION.md, sim-results.md
```

## Reference

Ni, Y. & Zhou, Y.-D. (2005). Teaching and learning fraction and rational numbers: The origins and implications of whole number bias. *Educational Psychologist*, 40(1), 27-52. https://doi.org/10.1207/s15326985ep4001_3

MIT licensed. © 2026 Mohammad Hoque.
