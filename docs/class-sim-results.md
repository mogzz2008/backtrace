# Class view: simulated evaluation

SIMULATED. 300 generated classes of 24 learners per row, seeded and deterministic (`node tests/sim-class.js`). The learners follow the same answer model the engine assumes, so this is an upper bound that checks the logic, not evidence about real classrooms.

"Gradebook bottom-N" takes the same number of learners as groups A+B, but picks the lowest scorers, which is the only grouping a score-only gradebook allows.

| Pack | Class make-up (SIMULATED) | Reteach-first is the biggest planted idea | Group A ("holds it") precision | Groups A+B precision | Groups A+B recall | Gradebook bottom-N precision | Guessers called "holds it" | Guessers called "likely" |
|---|---|---|---|---|---|---|---|---|
| Fractions & Decimals | Typical: 40% main idea, 15% second idea, 25% competent, 20% guessing | 97% | 100% | 91% | 94% | 77% | 0% | 4% |
| Fractions & Decimals | Guess-heavy: 25% main idea, 10% second idea, 25% competent, 40% guessing | 95% | 100% | 85% | 93% | 57% | 0% | 4% |
| Fractions & Decimals | Second idea is the bigger one: 15% main, 35% second, 30% competent, 20% guessing | 81% | 100% | 93% | 80% | 27% | 0% | 4% |
| Cyber Basics | Typical: 40% main idea, 15% second idea, 25% competent, 20% guessing | 97% | 100% | 94% | 84% | 50% | 0% | 1% |
| Cyber Basics | Guess-heavy: 25% main idea, 10% second idea, 25% competent, 40% guessing | 90% | 100% | 88% | 84% | 9% | 0% | 2% |
| Cyber Basics | Second idea is the bigger one: 15% main, 35% second, 30% competent, 20% guessing | 89% | 100% | 94% | 84% | 20% | 0% | 2% |

## Narrow-idea rule and close-call flag (16 Dec 2026, afternoon)

**Why the hardest fractions mix was weak.** Place-value language is probed on only 2 questions (q1, q11). A learner who holds it but slips on one of them shows the idea once, which the learner view correctly calls "one sign", so the class tally did not count them. Whole-number thinking is probed on 14 questions, so its holders are counted much more often. The result: when place-value language was the more common idea, the class view named whole-number thinking first 24% of the time.

**The rule, from that reasoning and not from fitting a number:** for the class tally only (the learner's own result does not change), a learner whose top idea is "one sign" counts as "likely" for that idea if the pack probes the idea on at most 2 questions, the single miss was rated certain, and the learner got at least 80% of the other questions right. Guessers rarely get 80% right. The 80% cut and the "certain" requirement were checked, not tuned: allowing "pretty sure" raised the hardest case to 85% but put 15-24% of competent simulated learners into a group (12-13% with "certain").

**Close call:** when the top two ideas are within 2 learners, the class view now says so and shows both, instead of presenting an order that the counts cannot support.

| Pack | Setting | Reteach-first right, before → after | Held-out seeds (offset 500000), before → after | Groups A+B recall, before → after |
|---|---|---|---|---|
| Fractions & Decimals | Typical | 97% → 97% | 96% → 97% | 94% → 94% |
| Fractions & Decimals | Guess-heavy | 94% → 95% | 90% → 92% | 93% → 93% |
| Fractions & Decimals | Second idea bigger (hardest) | 76% → 81% | 72% → 80% | 75% → 80% |
| Cyber Basics | Typical | 97% → 97% | 96% → 96% | 84% → 84% |
| Cyber Basics | Guess-heavy | 90% → 90% | 94% → 94% | 84% → 84% |
| Cyber Basics | Second idea bigger | 89% → 89% | 90% → 90% | 84% → 84% |

Random guessers placed in any group stay at 1-4%. Competent simulated learners placed in a group rise slightly (fractions 10-12% → 12-13%, cyber 13-14% → 16-17%).

Close-call flag after the change (same 300 classes per row):

| Pack | Setting | Classes flagged close | Biggest planted idea is one of the two shown | Not flagged: reteach-first right |
|---|---|---|---|---|
| Fractions & Decimals | Typical | 7% | 100% | 100% |
| Fractions & Decimals | Guess-heavy | 18% | 100% | 99% |
| Fractions & Decimals | Second idea bigger | 43% | 100% | 97% |
| Cyber Basics | Typical | 13% | 100% | 100% |
| Cyber Basics | Guess-heavy | 34% | 100% | 98% |
| Cyber Basics | Second idea bigger | 33% | 100% | 98% |

The fractions pack has only two idea families, so "one of the two shown" is guaranteed there; in Cyber Basics it is not, and it still held.
