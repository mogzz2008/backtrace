# Preregistered analysis plan for the pilot (written 16 Dec 2026, before any data)

This plan fixes, in advance, how the pilot in [EVALUATION.md](EVALUATION.md) will be analysed. **No learner data exists yet.** It adds detail to EVALUATION.md section 4; if the two ever disagree, the more specific statement here applies, and any later change is logged at the bottom with a date. It will be frozen with the git tag `protocol-v1` before the first session.

## Data and exclusions (fixed now)

- One row per learner session, linked only by a random code. Adults (18+) only.
- A session is **analysable** if the learner answered every question of the pack and gave a confidence rating for each. Sessions abandoned before that are reported as dropouts, not deleted silently.
- No outlier removal. No learner is excluded because the result looks odd.
- The interviewer's label is recorded **before** the interviewer sees Backtrace's result (Study A).

## Study A: does the diagnosis match a person?

| Item | Fixed choice |
|---|---|
| Primary outcome | Top-1 agreement: Backtrace's top diagnosis equals the blinded interviewer's label (including "none / gap" as a label). |
| Comparator | "First wrong answer" baseline and "most frequent tag" baseline, computed from the same responses. |
| Primary test | Exact McNemar test, Backtrace vs first-wrong-answer baseline, one-sided, alpha 0.05. |
| Effect estimate | Difference in agreement with a 95% interval (Wilson-based interval for paired differences). |
| Secondary outcomes (estimates and intervals only, no p-values) | Root-family agreement; agreement vs the "most frequent tag" baseline; precision and recall of the "held belief" label against the interviewer's judgement and against the repeat-item probe; confidence calibration (Brier score over the 3-level rating); completion time. |
| Missing interviewer label | Session excluded from the agreement analysis only, and counted in the report. |
| Interim look | At n = 25 only data quality is checked (missing fields, completion). No hypothesis test, no rule change. |
| Decision rule | Agreement of at least 70% with the lower confidence bound above the baseline's point estimate: "supports further use". Below 60%: rework tags or model first. |

## Study B: are the distractor tags reliable?

- Two reviewers label all 71 wrong options without seeing the author's tags. Cohen's kappa per pack, with a 95% interval from 2,000 bootstrap resamples of options.
- Kappa below 0.6 on a pack: rewrite that pack's tags and re-review. Options where reviewers disagree are rewritten regardless.

## Study C: does repair help?

- Primary outcome: per learner, (delayed-test items still showing the wrong idea after the control) minus (the same after Backtrace repair).
- Test: Wilcoxon signed-rank, two-sided, alpha 0.05; plus a paired mean difference with a 95% bootstrap interval.
- Learners lost to follow-up at 7 days are reported; the primary analysis uses complete pairs, and a sensitivity analysis counts a missing delayed test as "no change".

## Study D: classroom pilot kit (no data leaves the room)

Fixed in [PILOT-KIT.md](PILOT-KIT.md): outcomes D1 to D5, one case per classroom, no test below 5 classrooms, Wilson interval for D1 from 5 up. The class-view verdict rules ("holds it" = the learner's held-belief rule; "likely" = 2+ answers in the family (or, for an idea probed on at most 2 questions, one certain sign with at least 80% of the other questions right; class tally only), mostly not guesses, at least half of the control questions right, and the family's share of the learner's misses at least its share of the pack's wrong options plus 0.20; otherwise "check in person") are frozen as of 16 Dec 2026.

## Held-belief rule: frozen definition

A misconception is labelled **held belief** only if all three hold: it appears on 2 or more questions; every one of those answers was rated certain; and it accounts for at least 40% of the learner's wrong answers, or its family accounts for at least 85% of them (the concentration rule added 16 Dec 2026, see [HELD-BELIEF.md](HELD-BELIEF.md)). The 40% threshold was chosen on simulated learners, so Study A is its first fair test. It will not be changed after seeing pilot data without a dated entry below.

## Multiplicity and reporting

- One primary test per study. Everything else is descriptive.
- Publish the anonymised data, the analysis script and all results, including negative ones.

## Change log

- 16 Dec 2026: first version.
- 16 Dec 2026 (afternoon): added Study D (classroom pilot kit) and froze the class-view verdict rules, still before any data.
