# TAI-TH Youth Integrated Intelligence & Care Architecture

## 1. Purpose

The Youth Intelligence Hub changes the youth experience from a collection of disconnected screens into a coordinated, multi-domain assessment and care workflow. The goal is to connect context, not to create a single score or label for a young person.

## 2. Shared youth case context

The current prototype publishes a browser-session state object as `window.TAI_TH_STATE` and emits the `tai-th:state-updated` event whenever relevant Input Data or assessment fields change.

The shared context includes:
- Pseudonymous case code (never a student ID, name, phone number, or school identifier)
- Bullying and cyberbullying roles, frequency, impact, safety and support needs
- ACE-IQ exposure count
- Thai 9Q depression screening, GAD-7 anxiety, ST-5 stress, and 8Q safety signal
- Tobacco/vape status, product quantities, 30-day use days, and Stage of Change
- Sexual health counselling prompt, substance-use category/frequency, weapon carrying, fighting, injury/current safety
- Protective factor: access to a trusted adult
- Timestamp and human-review safety signals

The Youth Psychosocial Profile and Youth Intelligence Hub subscribe to this state during the current page session. A persistent context strip remains visible across pages. The prototype also provides explicit, user-triggered handoff of tobacco fields to Youth Tobacco Care and explicit recalculation/opening of Comorbidity & 8-Color.

## 3. Domain-to-module connections

| Data domain | Main purpose | Connected workflow |
|---|---|---|
| Bullying / Cyberbullying | Safety, impact, role-specific support | Youth Psychosocial Profile; safeguarding / school support |
| ACE | Trauma-informed understanding | Youth Psychosocial Profile; mental-health assessment |
| Depression / Anxiety / Stress | Symptom screening and follow-up | Youth Psychosocial Profile; Comorbidity; human mental-health review |
| Tobacco / Vape | Prevention and cessation | Youth Tobacco Care; MI; follow-up |
| Sexual health risk | Confidential, nonjudgmental counselling | Adolescent-friendly health service |
| Substance use | Brief assessment and appropriate referral | Health professional / substance-use service |
| Weapon carrying / Fighting | Immediate safety and violence-prevention assessment | Child protection / school safeguarding / appropriate services |
| Protective factors | Identify trusted adults and support resources | Shared care plan and follow-up |

Population Analytics and Spatial 8-Color should use only sufficiently aggregated, de-identified data. Smart Care is an older-adult safety workflow and must remain a separate bounded context. Do not copy sensitive youth mental-health or sexual-health data into Smart Care or AI Counseling.

## 4. Real-time boundary

**Implemented now:** live updates within the same browser tab/session; shared state is held in memory; Youth Intelligence Hub and Youth Psychosocial Profile refresh as inputs change; a shared context strip is visible across pages; explicit handoffs to Youth Tobacco Care and Comorbidity are available.

**Not implemented / not claimed:** multi-user collaboration, cross-device synchronization, durable case storage, authentication, role-based access, audit trails, encrypted database persistence, real-time server events, external referral APIs, or production clinical decision support.

A future production implementation should use a governed API and database with authenticated user roles, least-privilege access, encryption in transit/at rest, audit logging, consent/assent and safeguarding workflows, retention/deletion rules, monitoring, backup/recovery, and an approved data-sharing agreement. A WebSocket or server-sent-event layer may then publish case updates to authorized team members.

## 5. Latent Profile Analysis (LPA) and Latent Class Analysis (LCA)

Do not infer latent classes from one case. These are cohort-level statistical models, not real-time individual diagnoses.

- **LPA** is appropriate when the selected indicators are continuous (for example, validated scale scores or well-defined continuous frequency indicators).
- **LCA** is appropriate when indicators are categorical/binary (for example, exposure categories or behavior occurrence).
- Mixed indicator sets may require a carefully specified mixed-indicator latent-variable model; do not simply mix arbitrary scales and categorical variables and call the result LPA.

Recommended analysis workflow:
1. Define a theory-led indicator set and age-appropriate measurement model.
2. Check instrument validity, scoring, missingness, distributions, local dependence, and measurement comparability across age/sex groups.
3. Fit a pre-specified range of class solutions; compare AIC, BIC, sample-size adjusted BIC, likelihood-ratio tests where available, entropy, class size, posterior probabilities, convergence and interpretability.
4. Use multiple starts and sensitivity analyses; evaluate stability and class replication in a hold-out or external cohort.
5. Describe classes using neutral, data-grounded labels; report uncertainty and avoid deterministic assignment.
6. Examine differential classification, fairness, and whether class membership actually changes the type of support offered.
7. Keep a human-reviewed care plan separate from latent class membership.

Do not choose the number of classes by entropy alone. Sample size requirements should be explored by simulation for the intended model, indicator distributions, class proportions, and missingness. Consider R packages such as `tidyLPA` or `poLCA` only after the analysis plan and data governance are approved.

## 6. Ping Pong / 8-color care response

The prototype's 8-color scheme is a proposed operational extension for service coordination, not an official validated 8-color SoBCh standard. The official Ping Pong NCD model is commonly described as seven colors; the TAI-TH grey category is an additional complexity/data-review layer.

Suggested interpretation for future human-reviewed workflow:
- White: universal prevention / no current concern identified after adequate assessment
- Light green: protective context or exposure without current support need
- Dark green: past or early concern that is stable / managed
- Yellow: emerging concern; brief intervention and scheduled follow-up
- Orange: multiple co-occurring needs; coordinated multidisciplinary support
- Red: substantial or persistent concern; prompt professional assessment
- Grey: complex, conflicting, incomplete, or socially complicated case requiring case review (not a severity rank)
- Black: immediate danger or urgent safeguarding/emergency pathway

Color should communicate the **response intensity**, not identity, diagnosis, moral judgment, or a latent class. A human professional must confirm the response level under an approved SOP. A missing assessment must never be interpreted as a negative screen. A positive sexual-health, substance-use, weapon-carrying, or fighting response is not by itself an automatic Black/Red assignment.

## 7. Youth risk-behavior assessment safeguards

The prototype adds brief, optional fields for:
- Unprotected sexual behavior in the previous 12 months
- Substance category and frequency in the previous 30 days
- Weapon carrying in the previous 30 days
- Physical fighting frequency
- Current injury, threat, or risk of recurrence
- Access to a trusted adult

Ask privately and nonjudgmentally, explain confidentiality and its safeguarding limits, allow the young person to decline, and collect only the minimum information required. Do not collect names of peers, weapon specifications, explicit sexual narratives, images, links, or detailed incident descriptions in this form. Use age-appropriate assent/consent and local safeguarding procedures. Sexual-health disclosure should trigger confidential adolescent-friendly counselling, not automatic punishment or risk-color escalation.

## 8. Validation and production readiness

Before real-world use:
- Review content validity and age appropriateness with youth, school health, child-protection, mental-health, and adolescent-health experts.
- Validate Thai versions, scoring, cutoffs, licensing, and referral SOPs for every instrument.
- Conduct usability and cognitive interviews with adolescents using safe, ethical procedures.
- Test missing/declined responses, conflicting reports, false positives/negatives, urgent safety paths, and accessibility.
- Validate the latent model independently and assess fairness across subgroups.
- Complete ethics review, privacy impact assessment, consent/assent, access controls, incident response and retention policy.
- Use synthetic data only in the public demo until the full governance and security stack is in place.
