# Class view: simulated evaluation

SIMULATED. 300 generated classes of 24 learners per row, seeded and deterministic (`node tests/sim-class.js`). The learners follow the same answer model the engine assumes, so this is an upper bound that checks the logic, not evidence about real classrooms.

"Gradebook bottom-N" takes the same number of learners as groups A+B, but picks the lowest scorers, which is the only grouping a score-only gradebook allows.

| Pack | Class make-up (SIMULATED) | Reteach-first is the biggest planted idea | Group A ("holds it") precision | Groups A+B precision | Groups A+B recall | Gradebook bottom-N precision | Guessers called "holds it" | Guessers called "likely" |
|---|---|---|---|---|---|---|---|---|
| Fractions & Decimals | Typical: 40% main idea, 15% second idea, 25% competent, 20% guessing | 97% | 100% | 91% | 94% | 77% | 0% | 4% |
| Fractions & Decimals | Guess-heavy: 25% main idea, 10% second idea, 25% competent, 40% guessing | 94% | 100% | 85% | 93% | 57% | 0% | 4% |
| Fractions & Decimals | Second idea is the bigger one: 15% main, 35% second, 30% competent, 20% guessing | 76% | 100% | 92% | 75% | 27% | 0% | 4% |
| Cyber Basics | Typical: 40% main idea, 15% second idea, 25% competent, 20% guessing | 97% | 100% | 94% | 84% | 50% | 0% | 1% |
| Cyber Basics | Guess-heavy: 25% main idea, 10% second idea, 25% competent, 40% guessing | 90% | 100% | 88% | 84% | 9% | 0% | 2% |
| Cyber Basics | Second idea is the bigger one: 15% main, 35% second, 30% competent, 20% guessing | 89% | 100% | 94% | 84% | 20% | 0% | 2% |

## Above-chance rule (added the same afternoon, tuned on this simulator)

The first version let 11-26% of random guessers into "likely", because whole-number thinking owns 16 of the 35 wrong options in the fractions pack, so random misses land there often. The class view now also requires the family to take at least (its share of the pack's wrong options + 0.20) of the learner's misses; otherwise the learner goes to "check in person". Margins 0.15, 0.20, 0.25 and 0.30 were tried on this simulator and 0.20 kept, so these numbers are not an independent test.

| Pack | Setting | Reteach-first right, before → after | Guessers in "likely", before → after | Groups A+B recall, before → after |
|---|---|---|---|---|
| Fractions & Decimals | Typical | 96% → 97% | 24% → 4% | 94% → 94% |
| Fractions & Decimals | Guess-heavy | 91% → 94% | 24% → 4% | 93% → 93% |
| Fractions & Decimals | Second idea bigger | 62% → 76% | 26% → 4% | 79% → 75% |
| Cyber Basics | Typical | 97% → 97% | 12% → 1% | 84% → 84% |
| Cyber Basics | Guess-heavy | 92% → 90% | 11% → 2% | 84% → 84% |
| Cyber Basics | Second idea bigger | 87% → 89% | 12% → 2% | 85% → 84% |
