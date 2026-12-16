# The "held belief" label: fixing confident guessing (16 Dec 2026)

**All numbers here come from simulated learners.** No real student has used Backtrace yet.

## The weakness

The robustness check ([ROBUSTNESS.md](ROBUSTNESS.md)) found that the old rule, "same idea on 2+ questions, all rated certain", trusts the learner's confidence rating. Simulated random guessers who also mark their guesses "certain" were wrongly labelled "held belief" **51%** of the time in Fractions & Decimals and **72%** in Cyber Basics.

## The signal used

A learner who holds one wrong idea gets most of their wrong answers from that idea. A learner who guesses at random spreads wrong answers across many different tags, so even when one tag happens to appear twice and both are rated "certain", that tag explains only a small share of the wrong answers.

**New rule.** A misconception is a held belief only if:
1. it appears on 2 or more questions,
2. every one of those answers was rated certain, and
3. **concentration:** it accounts for at least **40%** of all the learner's wrong answers, **or** its whole family (a shared underlying habit, such as whole-number thinking shown as several different specific ideas) accounts for at least **85%** of them.

Otherwise the repeated, certain pattern is shown as "scattered" and the card says it looks more like scattered guessing than one held idea. The top diagnosis and the repair order are unchanged; only the "held belief" label is affected.

Response times and answer changes are not recorded by the app, so they could not be used.

The family route was added because the first version (40% for the single idea only) stopped labelling a learner who shows several *different* whole-number ideas, all rated certain, with every miss inside that family. That learner is the app's own browser-test case, and the browser test caught the regression. With the family route, that learner is labelled again, and the guesser false positives stay near zero (below).

## Choosing the thresholds

Candidate signals were compared on the same simulator (`/workspace` scratch script, results below). "Recall" is the share of planted-idea learners who get the "held belief" label; "FP" is the share of learners with no planted idea who get it wrongly.

| Candidate extra condition | Recall, baseline (math / cyber) | FP, overconfident guessers (math / cyber) |
|---|---|---|
| None (old rule) | 24% / 26% | 51% / 72% |
| No correct answer on a question that offered the idea | 21% / 23% | 41% / 58% |
| Idea picked on at least 75% of the questions that offered it | 23% / 23% | 39% / 51% |
| Concentration: at least 40% of wrong answers (single idea only) | 23% / 26% | 0.1% / 0.0% |
| **Concentration: idea at least 40%, OR family at least 85% (final rule)** | **23% / 26%** | **0.3% / 0.0%** |
| No correct answer on a question that offered the idea, OR at least 50% of wrong answers | 24% / 26% | 41% / 58% |

The 40% threshold was chosen because it removed the overconfident-guesser false positives while barely changing recall; 34% gave the same result. **This threshold was tuned on the simulator, so it is not validated.** Study A of the pilot is its first fair test.

## Before and after

False "held belief" labels for learners with **no** planted misconception (3,000 simulated learners each):

| Learner | Math before | Math after | Cyber before | Cyber after |
|---|---|---|---|---|
| Competent (90% right), normal confidence | 0% | 0% | 0% | 0% |
| Random guessers, normal confidence | 2% | **0%** | 3% | **0%** |
| Competent, overconfident | 2% | 2% | 4% | 4% |
| **Random guessers, overconfident** | **51%** | **0%** | **72%** | **0%** |
| Random guessers, always "certain" | not measured | 1% | not measured | 0% |

Share of learners who **do** hold the planted idea and get the "held belief" label (recall), by scenario:

| Scenario | Math before | Math after | Cyber before | Cyber after |
|---|---|---|---|---|
| Baseline | 24% | 23% | 26% | 26% |
| Overconfident | 53% | 52% | 53% | 52% |
| Underconfident | 1% | 1% | 1% | 1% |
| Leaky expression | 19% | 18% | 23% | 22% |
| Distractor pull | 24% | 23% | 24% | 24% |
| Careless | 20% | 18% | 21% | 18% |
| Two unrelated ideas | 25% | 22% | 25% | 21% |
| Combined stresses | 1% | 0% | 1% | 1% |

Top-1 accuracy of the diagnosis is unchanged in every scenario (the label does not affect ranking).

## Limits

- The rule assumes a guesser's wrong answers are spread over several tags. A guesser whose random answers happen to land mostly on one tag can still be labelled, which is why the "always certain" guesser rate is 1% in math, not exactly 0%.
- Learners with two unrelated ideas lose a few points of recall (25% to 22% math, 25% to 21% cyber), because each idea explains a smaller share of the wrong answers.
- A learner who holds one idea but also makes many unrelated careless mistakes may fall below 40% and lose the label. They still see the idea as the top diagnosis.
