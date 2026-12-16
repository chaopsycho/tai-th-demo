# TAI-TH Integrated Public Health Intelligence Platform
## Unified product architecture and delivery roadmap

**Architecture baseline:** 16 December 2026  
**Repository:** `chaopsycho/tai-th-demo`  
**Status:** Integrated prototype; not yet a production clinical/public-health information system.

## Product vision

TAI-TH is one public-health intelligence and care-coordination platform with multiple specialist workspaces. All workspaces should use one governed Common Data Model, a shared case/participant identity strategy, consistent provenance, and a traceable service workflow.

The platform is not a collection of unrelated dashboards. It connects:

**Population intelligence → data intake → multidimensional assessment → human-reviewed stratification → care planning → referral and response → follow-up → outcome evaluation → population-level learning.**

The platform supports people and services. It must not autonomously diagnose, stigmatize, rank, punish, or make high-impact decisions about a person.

## Product structure: retain specialist modules, remove duplicated functions

### 1. Command and intelligence
| Module | Primary responsibility | Must not duplicate |
|---|---|---|
| Executive Overview | Service and population-level command center; indicators, alerts, data freshness, operational status | Detailed statistical/ML analysis |
| Integrated Intelligence | Cross-module synthesis, pathway status, decision-support summaries and traceability | A second analytics engine |
| Youth Intelligence Workbench | Youth cohort exploration, psychosocial profile discovery and case-to-cohort bridge | General-purpose statistical methods |
| Youth Intelligence Hub | Person-centred consolidated youth view, needs and care navigation | Separate duplicate youth registry |

### 2. Data and research
| Module | Primary responsibility | Must not duplicate |
|---|---|---|
| Input Data | Person/case intake and validated assessment entry | Dataset-level CSV modelling |
| Population Analytics | Descriptive population surveillance, subgroup and trend summaries | ML training and inferential testing |
| TAI-TH DataLab | Single advanced analytics engine: data loading, preprocessing, attribute selection, descriptive/inferential statistics, classification, regression, clustering, association rules, visualization, experiments, saved models and research reports | Parallel Research Analytics Studio |
| Data Dictionary | Definitions, code lists, instruments, scoring metadata, provenance and mapping | Data entry forms |

### 3. Risk and health profile
| Module | Primary responsibility | Must not duplicate |
|---|---|---|
| Youth Psychosocial Profile | Integrated youth assessment: bullying/cyberbullying, ACE, depression, anxiety, stress, safety, substance use, sexual risk, violence and protective factors | Independent risk scoring engines |
| Comorbidity & 8-Color | Holistic health/comorbidity assessment and transparent PBRI 8-colour care grouping | AI diagnosis or opaque risk labels |
| Risk Segmentation | Exploratory, population-level clustering and latent profile/class discovery | Individual clinical triage |
| Risk Prediction | Validated model-based estimates with calibration, uncertainty and model cards | Automatic care decisions |
| Spatial 8-Color | Aggregated geographic patterns and service coverage | Individual-level location tracking |

### 4. Care, referral and evaluation
| Module | Primary responsibility | Must not duplicate |
|---|---|---|
| Youth Tobacco Care | Youth-specific prevention, brief intervention, safeguarding, referral and follow-up pathway | General analytics |
| AI Counseling Center | Person-centred motivational interviewing support; text/voice agent with human escalation | Clinical diagnosis or autonomous prescribing |
| Smart Care & Safety | Older-adult safety monitoring, wearable/device events, community responder workflow and follow-up | Youth risk profiling |
| Evaluation Workspace | Participant registry, repeated measures, AI-MI session log, MI fidelity review, follow-up completion and exports | A separate participant identity store |

## Canonical service workflow

1. **Register / Import** — pseudonymous person or cohort identifier, source, consent/assent status, data provenance and minimum necessary data.
2. **Assess** — standardized instruments, clinical history, behavioural and psychosocial context, protective factors and immediate safety.
3. **Validate** — completeness, instrument version, scoring rules, range checks, duplicate checks and human review.
4. **Understand** — descriptive summaries, population comparisons, clustering/latent profiles and validated prediction where appropriate.
5. **Plan** — a human-reviewed care plan, shared decisions, goals, responsible team and review date.
6. **Deliver / Refer** — counselling, brief intervention, community support, clinical referral and escalation for urgent safety concerns.
7. **Follow up** — scheduled assessments, service contacts, referral acceptance, attendance and outcome tracking.
8. **Evaluate / Improve** — individual progress, service quality, equity, population outcomes and model monitoring.

Every transition should have a timestamp, responsible role, source module, status and audit event. A missing step must be visible rather than silently treated as completed.

## Common Data Model principles

- Use a pseudonymous `case_code` / `participant_id`; keep direct identifiers in a separately secured identity service, never in the analytics dataset.
- Keep person, assessment, observation, care plan, referral, encounter, follow-up, device event and model output as distinct linked entities.
- Every assessment stores instrument name/version, language, completion date, scorer, missingness, raw responses (where permitted), derived score and scoring-rule version.
- Store source module, record status, created/updated timestamps and provenance for every record.
- Use explicit statuses such as `draft`, `submitted`, `reviewed`, `referred`, `in_care`, `follow_up_due`, `closed`; draft data must not enter population analytics.
- Keep the PBRI 8-colour category and its criteria version separate from raw scores. The colour is a care-planning aid, not a diagnosis or permanent label.
- Aggregate and suppress small geographic cells before maps or population reports are shared.

## Analytics and model governance

DataLab is the single analytical engine. It should provide:
- Data loader, schema detection, data quality and preprocessing.
- Attribute selection and reproducible analysis configuration.
- Descriptive and inferential statistics with effect sizes, confidence intervals, assumptions and missing-data notes.
- Classification, regression, clustering, association rules, PCA and latent profile/class methods.
- Random Forest and interpretable baselines, model comparison, stratified cross-validation, ROC/AUC and calibration.
- Visualizations, experiment registry, saved model metadata, model cards and reproducible report export.

Every model output must identify dataset/version, target, features, training/test strategy, validation results, limitations, fairness checks and date. A model must not be used for operational decisions until independently validated on representative data and approved through clinical/public-health governance.

## Production requirements before real public-health deployment

The current GitHub Pages prototype is a browser-side demonstration. The following are release gates, not optional polish:

1. **Backend and persistence:** managed database, backups, recovery testing, data retention and deletion policy.
2. **Identity and access:** authentication, role-based access, least privilege, staff/organization scope and session controls.
3. **Privacy and security:** encryption in transit and at rest, secrets management, audit logs, vulnerability testing, incident response and PDPA compliance.
4. **Clinical and safeguarding governance:** approved instruments and thresholds, human review, urgent-risk escalation, referral directory, consent/assent and child safeguarding procedures.
5. **Interoperability:** governed APIs and terminology mapping; consider FHIR resources for Patient, Observation, QuestionnaireResponse, CarePlan, ServiceRequest, Encounter and Device where suitable.
6. **Operational reliability:** monitoring, uptime, error handling, queue/retry for notifications, delivery receipts and clear offline behaviour.
7. **Validation:** usability testing with health workers and communities, clinical/public-health validation, model external validation, accessibility and equity assessment.
8. **Device integration:** authenticated device gateway, consent, data-quality checks, alert thresholds approved by clinicians, false-alarm management and responder acknowledgement.

## Implementation sequence

### Release A — Integration and navigation (current step)
- Keep all existing specialist modules.
- Group the navigation by service responsibility.
- Add an end-to-end workflow map to Executive Overview.
- Make cross-module navigation available without creating duplicate engines.

### Release B — Shared data and case workflow
- Move browser-only Common Data Model into a governed backend API.
- Define shared entities, identifiers, event history and status transitions.
- Connect Input Data, Youth Profile, Comorbidity, Youth Tobacco Care and Evaluation to the same governed records.
- Add role-based task queues and referral tracking.

### Release C — Analytics and decision support
- Complete and validate DataLab methods.
- Connect Population Analytics and Spatial views to governed aggregate datasets.
- Add model cards, versioning, calibration, fairness and reproducibility.

### Release D — Care delivery and integration
- Secure AI-MI text/voice integration with human escalation.
- Connect Smart Care device events and community responder workflow.
- Add service directories, notification delivery receipts and referral outcomes.

### Release E — Quality, safety and scale
- Security/privacy assessment, clinical governance, pilot testing, implementation evaluation and staged rollout.

## Current implementation facts and limitations

- The public prototype currently has 17 top-level navigation targets and an embedded Evaluation Workspace at `v0.6/index.html`.
- The DataLab statistical/ML tools and Research Report Generator are browser-side prototype functions.
- Common Data Model records are currently held in browser session memory; this is not a secure shared multi-user database.
- Smart Care has separate server/device integration components in the repository, but a deployed device/network connection must be verified independently.
- Synthetic metrics and sample cases must never be presented as actual prevalence, clinical findings or live service activity.
- GitHub Pages deployment and browser runtime must be verified after each release; a successful repository commit alone does not prove deployment or production readiness.
