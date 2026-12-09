# Source and tag audit (Cyber Basics pack)

Every Cyber Basics misconception has a "Sources" list in the app. This file records what each cited page actually says, checked on **8 Dec 2026** by reading the page text, and what is still only my inference. It is a self-check, **not** an expert review (see "Still missing").

| Misconception tag | Claim the app makes | Source and what it says | Verdict |
|---|---|---|---|
| `m_padlock` The padlock means the site is trustworthy | HTTPS encrypts the connection; it does not say who runs the site. Attackers get certificates too. | FBI IC3 PSA190610: criminals "are banking on the public's trust of 'https' and the lock icon" and increasingly use site certificates on phishing sites. Krebs (2018) reports the same trend. | Supported |
| `m_shield` A privacy tool makes me invisible or safe | Private windows and VPNs hide specific things from specific parties only. | Mozilla Private Browsing page: it "does not make you anonymous on the Internet. Your Internet service provider, employer, or the sites themselves can still gather information about pages you visit." EFF SSD "Choosing a VPN": a VPN masks your IP address from sites and moves trust from your ISP to the VPN provider. | Supported |
| `m_urgent` If it sounds urgent, it must be real | Urgency is a phishing sign; verify through a channel you open yourself. | CISA "Recognize and Report Phishing": common signs include "urgent or emotionally appealing language"; if you think it could be real, "don't click on any link or call any number in the message. Look up another way to contact the company". | Supported |
| `m_lookalike` Looking official or personal means it is real | A correct name, logo or personal detail proves nothing; the real domain is what counts. | CISA lists incorrect email addresses or links "like amaz a n.com" as a phishing sign. FBI IC3 advises checking "for misspellings or wrong domains". The point that personal details can come from earlier breaches (question c17) is my inference, not a quotation from either page. | Supported for domains; **inference** for breach-sourced details |
| `m_hashenc` Hashing is just encryption | A hash is one-way and is used to check a password; encryption is two-way. | OWASP Password Storage Cheat Sheet: hashing "is a one-way function ... it is impossible to 'decrypt' a hash", while "encryption is a two-way function". It recommends Argon2id, bcrypt or PBKDF2 for passwords. | Supported. The in-app hash demo uses plain SHA-256 only to show the one-way and avalanche behaviour, and says it is not suitable for storing passwords. |
| `m_complex` Symbols and rules make a password strong | Length and randomness matter more than composition rules; use a password manager or a passphrase. | NIST SP 800-63B-4: verifiers "SHALL NOT impose other composition rules (e.g., requiring mixtures of different character types)" and "SHALL NOT require subscribers to change passwords periodically"; single-factor passwords need a minimum of 15 characters. CISA "Use Strong Passwords": at least 16 characters, random, unique, "a memorable phrase of 4 - 7 unrelated words" is a passphrase. | Supported. Note: the CISA page carries an "Archived Content" banner on cisa.gov; it agrees with the current NIST text. |
| `m_reuse` A strong password is fine to reuse | Reuse lets one breach unlock other accounts; use unique passwords plus a second factor. | OWASP Credential Stuffing Prevention Cheat Sheet: credential stuffing is "testing username/password pairs obtained from the breach of another site", and MFA is "by far the best defense". CISA "Turn On MFA": even if someone steals your password, they cannot meet the second-step requirement. | Supported |
| `m_small` Nobody would bother attacking me | Many attacks are automated, so being unimportant is not protection. | OWASP (above) defines credential stuffing as an automated attack that reuses leaked pairs. CISA phishing page covers mass campaigns. "Nobody is chosen" is an interpretation, so the question explanation now states only what OWASP says: the pairs from one breach are tested against other sites. | Supported; wording softened in this version |

## Distractor-tag judgement calls I want a second pair of eyes on

- **c11** ("What can someone on the café Wi-Fi see over HTTPS?"): the option "Nothing at all, not even which site you visited" is tagged `m_shield`. It is really an over-belief in what HTTPS hides. The destination is usually still visible (server name or DNS), but newer protocols such as Encrypted Client Hello are changing that, so the "usually" matters.
- **Untagged wrong answers** (for example "Reply and ask whether it is real" in c10) are deliberately left untagged because they do not map to one of the eight ideas. They count as gaps, never as evidence for a misconception.
- Tags are single-label. A learner who picks "The padlock proves it is your bank" could hold `m_padlock`, or `m_lookalike`, or just have misread the question. This is why the engine only calls something a held belief when it recurs on 2+ questions with certain confidence.

## Fractions & Decimals pack

The place-value, decimal-length, fraction-size and fraction-addition misconceptions come from the research on whole-number bias (Ni and Zhou, 2005, *Educational Psychologist* 40(1), doi:10.1207/s15326985ep4001_3). The arithmetic behind every answer option is checked by a unit test. Distractor-to-misconception tagging is my own judgement and has not had a teacher review.

## Still missing

- A teacher or security professional independently labelling every distractor (the pilot's tag-reliability study measures this with Cohen's kappa).
- Re-checking these URLs before any real classroom use; guidance pages move and CISA's is already flagged as archived.
