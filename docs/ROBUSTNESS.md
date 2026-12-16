# Robustness check: simulated learners that break the engine's assumptions

**Simulated learners only. No real student has used Backtrace yet.** Everything in this file is a computer simulation, clearly labelled as such. It can show where the diagnosis logic is fragile. It cannot show that Backtrace works for real learners.

## Why this exists

The first simulation ([EVALUATION.md, section 1](EVALUATION.md)) generates learners with the same model the engine assumes: a planted misconception shows up as one of the wrong options tagged with it. That makes its 90-99% a circular upper bound. This second simulation deliberately **breaks** those assumptions in ways a real learner might, and measures how far accuracy falls.

Run it with `node tests/sim-robust.js --write`. It is deterministic (seeded). Raw output: [sim-robust-results.md](sim-robust-results.md).

## Design

- Each pack: 500 simulated learners per misconception (3,000 math, 4,000 cyber per scenario), plus 3,000 learners with no misconception per false-positive cell.
- Eight scenarios per pack:
  1. **Baseline**: the learner follows the engine's model (for reference).
  2. **Overconfident**: wrong answers rated "certain" 85% of the time.
  3. **Underconfident**: wrong answers rated "guessing" 55% of the time.
  4. **Leaky expression** (30%): the idea sometimes produces a wrong answer that is not tagged with any misconception.
  5. **Distractor pull** (25%): the idea sometimes leads to an option tagged with a *different* idea.
  6. **Careless** (10%): one answer in ten is random.
  7. **Two unrelated ideas** (40% of learners hold a second idea from another family).
  8. **Combined**: underconfident + leaky + careless at once.
- Metrics: top-1 accuracy (the top diagnosis is the planted idea), planted idea in the top 2, root family correct, a baseline that names the tag of the first wrong answer, and how often the planted idea gets the strict "held belief" label. Wilson 95% confidence intervals.
- Unlike the first simulation, the baseline here counts every learner, including those whose planted idea never showed up in their answers.

## Results: top-1 accuracy

| Scenario | Fractions & Decimals | Cyber Basics | First-wrong-answer baseline (math / cyber) |
|---|---|---|---|
| Baseline | 97% | 95% | 82% / 64% |
| Overconfident | 98% | 97% | 82% / 64% |
| Underconfident | 93% | 89% | 82% / 63% |
| Leaky expression | 89% | 91% | 74% / 63% |
| Distractor pull | 97% | 92% | 82% / 63% |
| Careless | 93% | 89% | 69% / 46% |
| Two unrelated ideas | 82% (top 2: 99%) | 77% (top 2: 97%) | 59% / 54% |
| Combined | 73% (top 2: 88%) | 73% (top 2: 88%) | 63% / 47% |

## Results: false "held belief" labels

| Learner without a misconception | Fractions & Decimals | Cyber Basics |
|---|---|---|
| Competent (90% right), normal confidence | 0% | 0% |
| Random guessers, normal confidence | 2% | 3% |
| Competent, overconfident | 2% | 4% |
| **Random guessers, overconfident** | **51%** | **72%** |

## What this shows

- **The top diagnosis is fairly robust to confidence miscalibration, careless answers, leaky expression and distractor pull**: it stays at 89-98% in those single-stress scenarios, and beats the first-wrong-answer baseline in every scenario.
- **Two unrelated ideas is the hardest case**: top-1 drops to 82% / 77%, because a single top diagnosis cannot name both. The planted idea is still in the top 2 for 99% / 97%, so the report's list of leads matters more than its headline.
- **Stacking stresses hurts**: 73% in both packs when underconfidence, leaky expression and careless answers combine.
- **The "held belief" label depends on learners rating their confidence honestly.** If a learner guesses at random *and* rates those guesses "certain", the rule can no longer separate a belief from a guess: false labels rise to 51% (math) and 72% (cyber). This is the clearest weakness found so far. The UI already tells learners that "certain" means they would bet on it, but nothing checks that. A follow-up question ("why did you pick that?") would be a stronger check and is on the roadmap.
- **The strict label is conservative** for honest learners: it recovers only about a quarter of planted ideas in the baseline, by design.

## Follow-up (16 Dec 2026)

The confident-guesser weakness above was addressed with a concentration rule: a held belief must also account for at least 40% of the learner's wrong answers. Before/after numbers are in [HELD-BELIEF.md](HELD-BELIEF.md). The tables on this page were regenerated after the change, so the false-positive rows show the new rule.

## Limits

- The stress parameters (30%, 25%, 10%, 40%, 85%, 55%) are my choices, not estimates from data. Different values would give different numbers.
- Simulated learners cannot reproduce the ways real students misread a question, run out of time, or use the confidence buttons inconsistently.
- The pilot in [EVALUATION.md](EVALUATION.md) (Study A) is still the test that counts. The public [usability and pilot test plan](USABILITY-TEST-PLAN.md) says how anyone can help run it.
