# Structured walkthrough of every question and distractor

**What this is.** A question-by-question review of both packs, done on 16 Dec 2026 by the same AI assistant that helped build them, against the sources listed in [SOURCE-AUDIT.md](SOURCE-AUDIT.md) and the unit-tested arithmetic. **It is not an independent expert review.** The reviewer wrote the items, so shared blind spots are possible. It is a checklist that an outside teacher or security professional can redo (Study B of the pilot asks two independent reviewers to do exactly that).

**How each item was checked.**
1. Is exactly one option correct, and is the arithmetic or security fact behind it right?
2. Does each tagged wrong option match the misconception it is tagged with, i.e. would a learner holding that idea pick it?
3. Is any wrong option ambiguous, arguably correct, or mistagged?
4. Does the item give away its answer (length, wording, position)?

Verdicts: **OK**, **note** (defensible, but worth a second opinion), **issue** (should change).

## Fractions & Decimals (16 questions, 35 wrong options, 22 tagged)

| Q | Correct answer check | Tagged distractors | Verdict |
|---|---|---|---|
| q1 hundredths digit of 3.762 | 6 is correct | 7 (tenths), 2 (thousandths), 3 (ones) all come from misreading place names | OK |
| q2 0.45 vs 0.5 | 0.5 | 0.45 = "longer decimal is bigger" | OK. "They are equal" is untagged and counts as a gap |
| q3 more pieces, each piece… | smaller | "bigger" = bigger denominator means bigger fraction | OK |
| q4 1/8 vs 1/5 | 1/5 | 1/8 = bigger denominator | OK |
| q5 decimal = 1/4 | 0.25 | 0.4 and 0.14 = copying the digits | OK |
| q6 order 0.6, 0.06, 0.66, 0.606 | 0.06, 0.6, 0.606, 0.66 | first option = ordering by length / treating decimals as whole numbers | OK |
| q7 1/2 + 1/3 | 5/6 | 2/5 = add tops and bottoms | OK. 2/6 is untagged (adds tops only? ambiguous), left as a gap |
| q8 1/4 + 1/4 mile | 1/2 | 2/8 = add tops and bottoms | OK |
| q9 8 × 0.5 | less than 8 | "greater than 8" = multiplying always grows | OK |
| q10 6 ÷ 1/2 | 12 | 3 = dividing always shrinks | OK |
| q11 5 in hundredths place | 0.05 | 0.5, 0.005, 5.0 = place names swapped | OK |
| q12 1/6 vs 1/4 | No, sixths are smaller | "Yes, 6 is more than 4" = bigger denominator | OK |
| q13 3/4 vs 3/8 | 3/4 | 3/8 = bigger denominator | OK |
| q14 fraction = 0.5 | 1/2 | 1/5 and 5/100 = copying digits | **note**: 5/100 = 0.05, so it could also be a place-value error; tagged `m_digits` |
| q15 half a batch of 3/4 cup | less than 3/4 | "more than" = multiplying always grows | **note**: the item never says "multiply", so a learner could misread "half a batch" as "half as much again". Wording could be tightened |
| q16 2 cups in 1/4-cup scoops | 8 | 1/2 = dividing shrinks / inverting | **note**: "1/2 a scoop" is also what you get from 1/4 ÷ 2, so the tag is a judgement call |

Arithmetic of every option is also checked by a unit test.

## Cyber Basics (18 questions, 36 wrong options, 31 tagged)

| Q | Correct answer check | Tagged distractors | Verdict |
|---|---|---|---|
| c1 https + padlock tells you… | connection is encrypted | trustworthy company / no malware = padlock means safe (FBI IC3) | OK |
| c2 bank-verify-login.example with padlock | encrypted, could be attacker | padlock proves bank / phishing can't have padlock | OK |
| c3 private browsing protects from… | someone else on your device | ISP and sites / malware = privacy tool makes you safe (Mozilla) | OK |
| c4 VPN best described as… | shifts who sees traffic to the VPN company | anonymous and safe / phishing protection (EFF) | OK |
| c5 hashing vs encryption | hash one-way, encryption reversible | same thing / weaker encryption (OWASP) | OK |
| c6 hardest password to guess | four random words | P@ssw0rd! and Summer2026! = symbols and rules (NIST, CISA) | **note**: "four random words" is about 44 bits if drawn from a large list; fine as a comparison, but the stem says the attacker does not know you, which matters |
| c7 change that makes it hardest to crack | much longer with extra random words | add "!" / look-alike symbols (NIST) | OK |
| c8 reused strong password, forum breached | tried on email and other sites | none / only forum affected (OWASP credential stuffing, CISA MFA) | OK |
| c9 why attack an ordinary student | valuable and automated | would not / only if famous | OK |
| c10 urgent IT email | go to official site yourself | click quickly = urgency (CISA) | OK. "Reply and ask" untagged, a gap |
| c11 HTTPS on café Wi-Fi | roughly which site, not contents | "nothing at all" tagged `m_shield` | **note**: really an over-belief in HTTPS; already flagged in SOURCE-AUDIT.md |
| c12 mybank.com.account-check.example | whoever owns account-check.example | starts with mybank.com = lookalike; padlock = `m_padlock` | OK |
| c13 why store a salted hash | stolen database does not hand out passwords | staff can decrypt / show it back = hashing is encryption | OK |
| c14 NIST SP 800-63B-4 | long passwords, drop symbol rules and routine changes | capital + number + symbol + 90-day change (NIST says SHALL NOT) | OK |
| c15 stop credential stuffing | unique password + MFA | reused / monthly change of shared password | OK |
| c16 leaked pairs, how picked | script tries every pair | richest / recently posted | OK |
| c17 personal details in email | proves nothing | really from bank = lookalike/official means real | **note**: the claim that such details come from earlier breaches is an inference, not a quote |
| c18 boss asks for gift cards urgently | check through a trusted channel | buy quickly = urgency | OK. "Reply asking how much" untagged, a gap |

## Summary

- **Issues found: 0.** Notes (judgement calls for an outside reviewer): q14, q15, q16, c6, c11, c17.
- No option was found to be arguably correct other than the marked one.
- Nothing here replaces Study B (two independent reviewers labelling all 71 wrong options, Cohen's kappa).
