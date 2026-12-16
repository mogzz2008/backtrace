# Evaluation and plan

ConstructEd asks for depth of evaluation and planning. This file separates **what has been measured** (simulated learners and automated tests only), **what has not**, and a **pre-specified pilot with real learners** (design, sample sizes, metrics, decision rules, threats to validity, dates). Nothing here involves real students yet, and no result below should be read as evidence that Backtrace helps learners.

## 1. What was measured: simulated learners

`node tests/sim.js --write` plants one or two known misconceptions in synthetic learners, generates their answers and confidence ratings with noise (slips, random guesses, the idea only applying part of the time), and checks whether the engine names the planted idea. Seeds are fixed, so results reproduce. The raw tables are in [sim-results.md](sim-results.md) and are reproduced here.

**Read this carefully.**

- The synthetic learners follow the same model the engine assumes (a planted idea shows up as a tagged wrong option). These numbers are an **upper bound** that checks the engine's logic. They say nothing about real students.
- I tuned the "held belief" rule (section 2) **on this same simulator**. That is tuning on the test set. The pilot (section 4) is where it gets a fair test.

### Results

Counts are simulated learners whose planted idea showed up in at least one wrong answer. Quiz length is now 16 questions (Fractions & Decimals) and 18 (Cyber Basics).

| Pack | Simulated learners | Planted idea applied | n | Top-1 correct (Backtrace) | Root family correct | "First wrong answer" baseline | Right place to start |
|---|---|---|---|---|---|---|---|
| Fractions & Decimals | one planted idea | 90% of the time | 2393 | **99%** | **99%** | 84% | 86% |
| Fractions & Decimals | one planted idea | 75% of the time | 2331 | **97%** | **99%** | 84% | 85% |
| Fractions & Decimals | one planted idea | 60% of the time | 2221 | **94%** | **98%** | 81% | 86% |
| Cyber Basics | one planted idea | 90% of the time | 3191 | **97%** | **96%** | 64% | 87% |
| Cyber Basics | one planted idea | 75% of the time | 3114 | **93%** | **94%** | 63% | 87% |
| Cyber Basics | one planted idea | 60% of the time | 3005 | **90%** | **92%** | 63% | 86% |

| Pack | Test | n | Result |
|---|---|---|---|
| Fractions & Decimals | two planted ideas, both recovered in top 2 (applied 90%) | 1192 | **97%** |
| Cyber Basics | two planted ideas, both recovered in top 2 (applied 90%) | 2214 | **95%** |
| Fractions & Decimals | planted idea correctly labelled "held belief" (applied 90%) | 1789 | **25%** |
| Cyber Basics | planted idea correctly labelled "held belief" (applied 90%) | 2391 | **27%** |

**False positives**: learners with no planted misconception who are wrongly told they hold one. Each column adds a rule.

| Pack | Learner | n | Any tagged wrong answer (tag-only) | + confidence only | + two-question rule only | **Full rule: 2+ questions, all rated certain**|
|---|---|---|---|---|---|---|
| Fractions & Decimals | random guessers | 3000 | 100% | 49% | 92% | **2%** |
| Fractions & Decimals | competent learners (90% right, rest are slips) | 3000 | 54% | 10% | 4% | **0%** |
| Cyber Basics | random guessers | 3000 | 100% | 66% | 99% | **3%** |
| Cyber Basics | competent learners (90% right, rest are slips) | 3000 | 73% | 16% | 6% | **0%** |

How to read it:

- **Top-1 correct**: the misconception with the most evidence is the planted one. **Root family correct**: the top family matches. **Right place to start**: the first repair or a root concept lines up with the planted idea's concept.
- **First-wrong-answer baseline**: a tagged quiz with no aggregation (report the tag of the first wrong answer).
- **Cyber Basics is lower** than Fractions & Decimals because its ideas overlap more (a fake bank link can pull `m_padlock`, `m_lookalike` and `m_urgent`).

## 2. The false-positive problem, what I tried, and the trade-off

The previous version labelled **29% (math) and 33% (cyber)** of random guessers as holding a "firm belief", with one or two certain-but-wrong picks on tagged options.

1. **First idea: ask more questions per concept.** I went from 10 to 16 (math) and 10 to 18 (cyber) questions and re-ran the simulation. This **did not help on its own**. With more tagged options on the page, a pure guesser has more chances to land on one, and the confidence-only rule's false positives *rose* to 49% (math) and 66% (cyber). More questions only help when the rule asks for repeated evidence.
2. **What worked: a stricter rule.** A misconception is a **held belief** only if it appears on **2 or more questions and every one of those answers was rated certain**. The last four columns of the false-positive table above are an ablation: each rule alone is not enough (two-question rule only: 92-99% of guessers still flagged), the full rule is.
3. **Result:** random guessers wrongly labelled "held belief": **2% (math), 3% (cyber)**, down from 29% and 33%. Competent learners (90% right, rest slips): **0%** in both packs.
4. **The cost, stated plainly.** The strict label is also harder to earn. On learners who really do have the planted idea, only **25% (math) and 27% (cyber)** are labelled "held belief". Most real learners will see "likely root cause" or "a lead to check" instead. The **top diagnosis itself is unchanged** (90-99% on the simulator), so the app still names the idea and starts the repair. It just no longer claims certainty it cannot support. The interface says so: the results card reads *Root cause found* only for a confirmed held belief, *Likely root cause* for repeated evidence, and *A lead to check* for a single question.

Whether 25-27% recall is acceptable for real teachers is a question for the pilot, not for me.

## 3. What the automated tests also cover

- 19 engine tests (`npm test`): pack validation, the arithmetic fact behind every math claim, a perfect run finds nothing, guessed-right answers are "shaky", the lead vs held-belief rule (including the all-certain requirement), root-vs-symptom logic, repair-queue order, source-URL validation, and two learners with the same score getting different diagnoses.
- Browser checks (Playwright + Chrome) at desktop, 375 px and 320 px: full quiz in both packs, results, graph layout (nodes inside the box, no overlap, **no edge passes behind a node**, no text overflowing a node), every repair loop including a wrong re-test, the domain-reading demo, sources on every repair card, receipt, persistence across reload, keyboard answering, and a pasted pack with script-injection payloads.
- Source and tag self-audit: [SOURCE-AUDIT.md](SOURCE-AUDIT.md).

## 4. Pilot protocol (specified before collecting any data)

**Purpose:** decide whether Backtrace's diagnosis agrees with an informed human, whether its repair beats "here is the right answer and why", and whether the distractor tags are reliable. It is a go/no-go and tag-fixing pilot, **not** a proof of effectiveness.

**Participants:** adults (18+), undergraduates or recent learners in the target audience, recruited by open call at BMCC / CUNY, a peer tutoring centre and personal contacts. Inclusion: not a maths or cyber major for the corresponding pack (so there are misconceptions to find). No names, emails or accounts are stored; sessions are linked by a random code.

**Ethics:** the plan is to ask the BMCC / CUNY Human Research Protection Program whether this qualifies for an exempt determination **before any data is collected**. I have not contacted them yet. If they say it needs fuller review, the timeline moves. Minors are excluded.

### Study A: does the diagnosis match a person? (n = 50, minimum 40)

1. Learner takes a Backtrace quiz (either pack).
2. Within the same session, a **blinded interviewer** (a tutor or teacher who has not seen the app's result) runs a 10-minute think-aloud on the learner's wrong answers and writes down which wrong idea the learner holds (or "none / gap"), using the pack's list of ideas plus an "other" option.
3. Compare the interviewer's label with Backtrace's top diagnosis, and with the first-wrong-answer baseline.
4. A second, unblinded probe tests *held belief*: the learner gets a new item testing the same idea, and a "why" prompt. A held belief should repeat.

- **Primary metric:** top-1 agreement (Backtrace vs interviewer). **Comparison:** Backtrace vs first-wrong-answer baseline on the same learners, paired (exact McNemar test).
- **Secondary metrics:** root-family agreement; precision of the "held belief" label (does the wrong idea repeat on the new item?); recall of held belief among learners the interviewer says hold the idea; calibration of confidence (Brier score for the 3-level rating, and the share of "certain" answers that were wrong); time to complete; completion rate.
- **Sample-size rationale:** I simulated paired outcomes (agreement 80% for Backtrace vs 60% for the baseline, correlation 0.3 between the two on the same learner). n = 30 gives about 49% power, n = 40 about 66%, **n = 50 about 78%** (one-sided exact McNemar, alpha 0.05). I pick **50**. A real gap of that size (20 points) is what would make the app worth using; a smaller gap is not detectable at this n, and I will say so. With n = 50 the 95% Wilson interval for a 75% agreement is roughly 62-85%, and about 60-86% at n = 40, so single numbers will come with their intervals.
- **Decision rule (fixed in advance):** agreement of at least 70% with a lower confidence bound above the baseline's point estimate counts as "supports further use". Below 60% means the tags or model need rework before anything else.

### Study B: are the distractor tags reliable? (all 71 wrong options)

Two independent reviewers (one maths teacher or tutor, one security-trained person for the Cyber pack) label every wrong option with a misconception from the list, or "none", **without seeing my tags**. Report Cohen's kappa per pack and the list of disagreements.

- **Sample-size rationale:** the unit is the wrong option, so n is fixed: 35 math + 36 cyber = 71 options. Assuming 85% observed agreement and 22% chance agreement, the standard error of kappa is about 0.05, so a kappa near 0.8 would come with roughly a +/-0.10 interval.
- **Decision rule:** kappa below 0.6 on a pack means that pack's tags are rewritten and re-reviewed before it is used with learners; individual options where the reviewers disagree are rewritten regardless.

### Study C: does repair help? (within-learner, n = 40 analysed; recruit 60)

Learners from Study A with **two** diagnosed misconceptions (ideally from different families) get one repaired with Backtrace's *feels right / breaks / demo / re-test* loop, and the other with a control: the same fix text and a worked example, but no demo and no diagnosis-driven order. Assignment of which idea gets which is randomised and counterbalanced. **Seven days later**, each learner answers three **new** items per idea (not the quiz or re-test items).

- **Primary metric:** per learner, the difference in the number of the 3 delayed items that still show the targeted wrong idea (control minus Backtrace). **Analysis:** paired t-test or Wilcoxon signed-rank, with a 95% interval for the mean difference.
- **Sample-size rationale:** for a paired design, 80% power at alpha 0.05 (two-sided) for a standardised difference of 0.45 needs about 40 learners (7.84 / 0.45^2 is about 39, plus a small-sample allowance). I do not expect every Study A learner to have two ideas or return after a week, so I plan to recruit about 60 to analyse 40. A smaller effect than 0.45 cannot be detected at this size.
- **Decision rule:** Backtrace is "worth keeping" only if the interval for the difference excludes zero in its favour. A null result is reported as a null result and the repair content is reworked.

### Analysis plan and reporting

- The protocol, metrics and decision rules above are frozen in this file (git tag `protocol-v1`) **before** the first session. Any change afterwards is logged with a date.
- Primary hypotheses only get p-values; everything else gets estimates with 95% intervals (no fishing across many secondary outcomes).
- Report **every** learner who started (including dropouts), publish the anonymised data and analysis script in the repo, and publish negative results with the same prominence as positive ones.
- Because I tuned the held-belief rule on the simulator, Study A's held-belief precision and recall are the **first fair test** of it; the rule's threshold is not changed after seeing Study A data without logging it.

## 5. Threats to validity

| Threat | Why it matters | What I plan to do about it |
|---|---|---|
| Circular simulation | Simulated learners obey the engine's model, so scores are inflated. | Labelled an upper bound everywhere; the pilot replaces it. |
| Tuning on the test set | The held-belief rule was tuned on the simulator that measures it. | Disclosed; Study A is a clean test; threshold frozen before data. |
| Tag authorship | I wrote the tags and the tests, so errors can be shared. | Study B uses independent reviewers who never see my tags. |
| Interviewer blinding | A small team may leak the app's result to the interviewer. | Interviewer is a different person and leaves the room during the quiz; report any slip. |
| Interviewer reliability | A person's judgement of "what the learner believes" is not ground truth. | Second interviewer on a 20% subsample; report agreement between them. |
| Volunteer and novelty bias | People who sign up may be more motivated than the target audience. | Recruit through a tutoring centre as well as friends; report who volunteered. |
| Testing effect | Re-testing on the same items measures memory. | Delayed items are new; control gets the same exposure time. |
| Spill-over between ideas | Repairing one idea may fix a related one in the same family. | Pick pairs from different families where possible; report the rest separately. |
| Calibration of confidence | Some people always say "certain". | Report the share of "certain" answers; compare with accuracy. |
| Small n | Wide intervals; only large effects are detectable. | Stated in each sample-size rationale; pilot is go/no-go, not proof. |
| Narrow content | Two packs, one author. | Teacher-authored packs are future work (roadmap). |

## 6. Timeline (dates are targets, not commitments)

| When | What |
|---|---|
| 8-31 Dec 2026 | Submit ConstructEd entry. Ask BMCC / CUNY HRPP about exempt status. Recruit two tag reviewers. |
| 4-17 Jan 2027 | Reviewers label all 71 wrong options (Study B). Compute kappa; fix tags. |
| 18-31 Jan 2027 | Freeze packs v1.1 and this protocol (`protocol-v1` tag). Dry-run with 3 people and fix usability problems. |
| 1 Feb-12 Mar 2027 | Study A sessions (about 9 per week for 6 weeks, 25 minutes each). Interim check of data quality at n = 25 (no hypothesis testing). |
| 15 Feb-26 Mar 2027 | Study C first sessions run inside Study A; delayed 7-day tests follow each learner. |
| 29 Mar-9 Apr 2027 | Analysis (scripts written and committed in advance). |
| By 30 Apr 2027 | Publish results, data and a v2 write-up, including anything that failed. |

If the HRPP asks for more than an exempt determination, Study A starts later and the rest shifts by the same amount.

## 6b. Evidence added on 16 Dec 2026 (still no real learners)

- **Robustness simulation** with learners that break the engine's assumptions: [ROBUSTNESS.md](ROBUSTNESS.md). Top-1 stays 89-98% under single stresses, drops to 82% / 77% with two unrelated ideas (top 2: 99% / 97%) and to 73% with combined stresses. Weakness: if random guessers rate their guesses "certain", false "held belief" labels rise to 51% / 72%.
- **Structured walkthrough** of all 34 questions and 71 wrong options: [WALKTHROUGH.md](WALKTHROUGH.md). Done by the AI assistant that helped build the packs, so it is **not** an independent expert review. No wrong keys found; six judgement calls flagged.
- **Public usability test plan** with tasks, measures and a sheet: [USABILITY-TEST-PLAN.md](USABILITY-TEST-PLAN.md). No sessions run yet.

## 6c. Held-belief label fix and baseline comparison (16 Dec 2026, simulated learners only)

- The concentration rule and before/after numbers are in [HELD-BELIEF.md](HELD-BELIEF.md): overconfident random guessers wrongly labelled "held belief" fell from 51% / 72% to 0% / 0%, and normal guessers from 2% / 3% to 0% / 0%. Recall of the label for planted ideas changed by at most 4 points.
- Comparison with simpler baselines: [baseline-comparison.md](baseline-comparison.md). Backtrace's top diagnosis is the confidence-weighted most-frequent tag, so it matches that baseline. It beats "first wrong answer" and "most frequent tag" in most scenarios, but plain "most frequent tag" is slightly better when learners are underconfident. The difference from the baselines is in the **held belief** label, which the baselines do not have.
- Preregistered analysis plan for the pilot: [ANALYSIS-PLAN.md](ANALYSIS-PLAN.md).

## 6d. Class view and classroom pilot kit (16 Dec 2026, simulated classes only)

The class view (class.html) turns several receipts into one reteach decision. Its verdicts reuse the learner's held-belief rule ("holds it") and add a "check in person" verdict for patterns built mostly from guesses or with most control questions (ones the idea cannot explain) wrong. On 300 simulated classes of 24 per setting ([class-sim-results.md](class-sim-results.md), `node tests/sim-class.js`): the reteach-first idea is the biggest planted idea 90-97% of the time in typical and guess-heavy classes, but only 81% (fractions) and 89% (cyber) when the second idea is the more common one; no random guesser lands in "holds it"; 1-4% of random guessers land in "likely" (11-26% before an above-chance rule was added, tuned on the same simulator). Groups A+B are more precise than taking the same number of lowest scorers in every setting (85-94% vs 9-77%). The same circularity caveat as section 1 applies. A classroom pilot that collects nothing outside the room is specified in [PILOT-KIT.md](PILOT-KIT.md) (Study D in ANALYSIS-PLAN.md); it has not been run.

## 7. What has not been done

- No real learners. No expert review of the distractor tags or the Cyber pack wording (a self-audit against sources is in SOURCE-AUDIT.md).
- 1-4 questions per concept is still thin evidence for any single learner. Results are a starting point for a conversation, not a grade.
- The repair loop has not been tested for whether it changes anything later.

## 8. Roadmap

1. Adaptive follow-up: ask a second question only where the first is ambiguous.
2. Spaced re-check: bring a repaired idea back after a day and a week.
3. Class view: done as a first version (section 6d). Next: improve the 81% case (a narrow idea that is more common than a broad one).
4. Pack authoring help, with a human review step before a pack can be used. Generated distractor tags are a hallucination risk and would never be shown to learners unreviewed.
5. Screen-reader audit with real users, and translations.
