# Class view: simulated evaluation

SIMULATED. 300 generated classes of 24 learners per row, seeded and deterministic (`node tests/sim-class.js`). The learners follow the same answer model the engine assumes, so this is an upper bound that checks the logic, not evidence about real classrooms.

"Gradebook bottom-N" takes the same number of learners as groups A+B, but picks the lowest scorers, which is the only grouping a score-only gradebook allows.

| Pack | Class make-up (SIMULATED) | Reteach-first is the biggest planted idea | Group A ("holds it") precision | Groups A+B precision | Groups A+B recall | Gradebook bottom-N precision | Guessers called "holds it" | Guessers called "likely" |
|---|---|---|---|---|---|---|---|---|
| Fractions & Decimals | Typical: 40% main idea, 15% second idea, 25% competent, 20% guessing | 96% | 100% | 82% | 94% | 75% | 0% | 24% |
| Fractions & Decimals | Guess-heavy: 25% main idea, 10% second idea, 25% competent, 40% guessing | 91% | 100% | 66% | 93% | 53% | 0% | 24% |
| Fractions & Decimals | Second idea is the bigger one: 15% main, 35% second, 30% competent, 20% guessing | 62% | 100% | 81% | 79% | 33% | 0% | 26% |
| Cyber Basics | Typical: 40% main idea, 15% second idea, 25% competent, 20% guessing | 97% | 100% | 90% | 84% | 51% | 0% | 12% |
| Cyber Basics | Guess-heavy: 25% main idea, 10% second idea, 25% competent, 40% guessing | 92% | 100% | 78% | 84% | 11% | 0% | 11% |
| Cyber Basics | Second idea is the bigger one: 15% main, 35% second, 30% competent, 20% guessing | 87% | 100% | 90% | 85% | 22% | 0% | 12% |
