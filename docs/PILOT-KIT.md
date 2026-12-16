# Classroom pilot kit (Study D): run it yourself, nothing leaves the room

Written 16 Dec 2026, before any data. **No session has been run.** Nobody has been contacted or recruited by the Backtrace author; this kit is published so a teacher or tutor who already uses the tool can choose to run it with their own class, the same way every time.

## Why this design

Studies A to C in [EVALUATION.md](EVALUATION.md) need ethics approval, interviewers and recruited adults. This one needs none of that from us, because **no learner data is collected by anyone outside the room**:

- Learners take the diagnostic on their own device and download their own receipt. A receipt has no name, email or account.
- The teacher drops the receipts into the [class view](../class.html). It runs in the browser tab; nothing is uploaded or stored.
- The only thing that may leave the room is the teacher's own filled-in report (below), which contains counts and the teacher's judgements, never a learner's answers. Posting it is optional.

Teachers should still follow their school's rules for using a new classroom tool.

## Question

Does the class view's **reteach-first** idea match what the learners themselves say when the teacher puts the "questions to discuss" on the board? And does it tell the teacher something they did not already expect?

## Procedure (one lesson, about 35 minutes)

1. **Before the lesson, teacher writes a prediction** on the report: which wrong idea they expect most of the class to hold (pick from the pack's families, or "none").
2. Learners take one pack (about 4 to 5 minutes) and download their receipt. They do not do the repair yet.
3. Teacher collects receipt files (shared folder, USB, or learners paste them), opens the class view, and **records before discussing**: reteach-first family, counts of "holds it", "likely" and "check in person", and the class average.
4. Whole-class discussion (10 minutes) of the three "questions to discuss". For each, the teacher asks "who was sure, and why?" and tallies which reasons voiced are the pack's named idea versus something else.
5. Groups A and B do the repair card for the reteach-first idea in the learner app; everyone does the re-test.

## Outcomes (fixed now)

| Outcome | How it is recorded |
|---|---|
| D1 Agreement | Did the reasons learners voiced in step 4 mostly match the reteach-first idea? (yes / partly / no, teacher's judgement, with the tally) |
| D2 Surprise | Did the reteach-first idea differ from the teacher's step-1 prediction? (yes / no) |
| D3 Check-in-person usefulness | For up to three "check in person" learners the teacher talked to: was there a real issue the class view could not name? (count) |
| D4 Re-test | Number of group A + B learners who passed the re-test of the reteach-first idea, out of how many. |
| D5 Time | Minutes from receipts collected to a reteach decision. |

## How results will be reported

Each classroom is one case, reported as it comes, including classrooms where D1 is "no". No pooling or significance test is planned below 5 classrooms. With 5 or more, D1 "yes or partly" will be reported as a proportion with a Wilson 95% interval. The rules in [ANALYSIS-PLAN.md](ANALYSIS-PLAN.md) about not changing thresholds after seeing data apply here too.

## Known weaknesses

- The teacher both predicts and judges agreement, so D1 can be biased toward the tool. The tally of voiced reasons is there to keep it concrete.
- Classes that choose to try a new tool are not typical classes.
- On simulated classes, the reteach-first idea is the biggest planted idea 62% to 97% of the time depending on the mix (see [class-sim-results.md](class-sim-results.md)); the weakest case is when a narrow idea (place-value names) is more common than the broad one.

## Report template

Use the GitHub issue form "Classroom pilot report" (`.github/ISSUE_TEMPLATE/pilot-report.md`) or copy this:

```
Pack:
Number of learners (receipts read):
Teacher's prediction (step 1):
Class view: reteach-first = ; holds it = ; likely = ; check in person = ; class average =
D1 Agreement (yes / partly / no) and tally of voiced reasons:
D2 Surprise (yes / no):
D3 Check-in-person learners with an issue the view could not name (n of n talked to):
D4 Re-test passed (n of n in groups A+B):
D5 Minutes to a reteach decision:
Anything that went wrong:
```
Do not include learner names, codes or answers.
