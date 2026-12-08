# Evaluation and plan

ConstructEd asks for depth of evaluation and planning. This is what has been measured, what has not, and what comes next. Nothing here involves real students yet.

## 1. What was measured: simulated learners

`node tests/sim.js` plants one or two known misconceptions in synthetic learners, generates their answers and confidence ratings with noise (slips, random guesses, the idea only applying part of the time), and checks whether the engine names the planted idea. Fixed random seeds, so results reproduce.

**Read this carefully:** the synthetic learners follow the same model the engine assumes (a planted idea shows up as a tagged wrong option). So this is an upper bound that checks the engine's logic, not evidence about real students.

## Results (400 simulated learners per planted idea, counting those whose planted idea showed up in at least one wrong answer; seeds fixed)

| Pack | Simulated learners | Planted idea applied | n | Top-1 correct (Backtrace) | Root family correct | "First wrong answer" baseline | Right place to start |
|---|---|---|---|---|---|---|---|
| Fractions & Decimals | one planted idea | 90% of the time | 2334 | **97%** | **98%** | 84% | 93% |
| Fractions & Decimals | one planted idea | 75% of the time | 2168 | **96%** | **98%** | 84% | 92% |
| Fractions & Decimals | one planted idea | 60% of the time | 1977 | **95%** | **97%** | 84% | 92% |
| Cyber Basics | one planted idea | 90% of the time | 2680 | **89%** | **91%** | 69% | 90% |
| Cyber Basics | one planted idea | 75% of the time | 2461 | **89%** | **91%** | 70% | 91% |
| Cyber Basics | one planted idea | 60% of the time | 2230 | **86%** | **90%** | 70% | 91% |

| Pack | Test | n | Result |
|---|---|---|---|
| Fractions & Decimals | two planted ideas, both recovered in top 2 (applied 90%) | 1123 | **95%** |
| Cyber Basics | two planted ideas, both recovered in top 2 (applied 90%) | 1534 | **84%** |
| Fractions & Decimals | random guessers wrongly labelled "firm belief" | 2000 | Backtrace (uses confidence): **29%**; tag-only baseline flags **100%** |
| Cyber Basics | random guessers wrongly labelled "firm belief" | 2000 | Backtrace (uses confidence): **33%**; tag-only baseline flags **100%** |

How to read it:

- **Top-1 correct**: the misconception with the most evidence is the planted one. **Root family correct**: the top family matches. **Right place to start**: the first repair or a root concept lines up with the planted idea's concept.
- **First-wrong-answer baseline**: a tagged quiz with no aggregation (report the tag of the first wrong answer). Aggregating across questions helps most in the Cyber pack, where the same idea appears in different questions.
- **Cyber Basics is lower** than Fractions & Decimals. Its ideas overlap more, and two of them can pull the same question.
- **Random guessers**: with no misconception at all, about a third are still labelled "firm belief" by chance (one or two confident wrong picks on a tagged option). The confidence rating roughly removes the rest, and a single-question pattern is always shown as a lead. That 29-33% is a real weakness; more questions per concept is the fix.

## 2. What the tests also cover

- 16 engine tests: pack validation, arithmetic facts behind every math claim, a perfect run finds nothing, guessed-right answers are "shaky", root-vs-symptom logic, repair-queue order, and a case where two learners with the same score get different diagnoses.
- Browser checks at desktop and phone width: full quiz, results, graph layout, repair loop (including a wrong re-test), receipt, persistence across reload, a pasted pack with script-injection payloads.

## 3. What has not been done

- No real learners. No expert review of the distractor tags or the Cyber pack wording.
- One or two questions per concept is thin evidence for any individual learner. Results are a starting point for a conversation, not a grade.
- The repair loop has not been tested for whether it changes anything later.

## 4. Pilot plan (pre-registered before any data)

| Question | Method | Success bar |
|---|---|---|
| Does the top diagnosis match what a person would conclude? | 8 short think-aloud sessions (BMCC / CUNY peers, tutors, volunteers). An interviewer who has not seen the app result names the misconception from the talk-through. Compare. | Agreement on at least 70% of learners with a diagnosis |
| Are the distractor tags right? | Two independent reviewers (a teacher and a tutor) label every wrong option with a misconception. Report agreement (Cohen's kappa) and rewrite the tags where they disagree. | Kappa of at least 0.6 before wider use |
| Does repair help? | Learners with the same diagnosis are split: Backtrace repair, or "here is the right answer and why". A week later, new items on the same ideas. | Fewer repeats of the targeted wrong idea than the control |
| Is the confidence rating honest? | Compare stated confidence with accuracy per learner. | Confident-wrong answers should be at least as stable on re-ask as the app claims ("held belief") |

No names, emails or accounts would be collected; the learning receipt already works that way.

## 5. Roadmap

1. More questions per concept, adaptive: ask a second question only where the first is ambiguous.
2. Spaced re-check: bring a repaired idea back after a day and a week.
3. Class view: teachers paste several anonymous receipts and see which family is most common in the room.
4. Pack authoring help, with a human review step before a pack can be used. Generated distractor tags are a hallucination risk and would never be shown to learners unreviewed.
5. Screen-reader audit with real users, and translations.
