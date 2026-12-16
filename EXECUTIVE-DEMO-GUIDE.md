# TAI-TH Executive Demonstration Guide

## Purpose

Demonstrate the TAI-TH platform as an integrated public-health intelligence and service workflow. This guide is for executive briefings, not clinical operations.

## Start here

1. Open the GitHub Pages prototype and select **Executive Demo & Model Studio** from the left navigation.
2. Select one of four synthetic scenarios:
   - Youth tobacco and psychosocial health
   - Adult NCD and lifestyle risk
   - Older adult safety and healthy ageing
   - Integrated population health
3. Choose 300, 600, 1,200 or 2,000 records and click **Generate synthetic dataset**.
4. Click **Run complete AI / ML demonstration**.
5. Inspect the DataLab tabs for model results, regression, clustering, association rules and visualizations.
6. Open the Research Report Generator in DataLab to create a session report.
7. Return to the Demo Center and walk through population intelligence, assessment, care, referral, Smart Care and Evaluation modules.

## Suggested 12-minute executive walkthrough

| Time | Demonstration | Executive message |
|---|---|---|
| 0–2 min | Executive Overview and integrated workflow | One platform connects intelligence, assessment, care and evaluation |
| 2–4 min | Generate a synthetic scenario | The system can create repeatable test cohorts without exposing personal data |
| 4–7 min | Run classification experiment | Compare Logistic Regression, Gaussian Naive Bayes and Random Forest using stratified 5-fold cross-validation |
| 7–9 min | Regression, K-means, association and visualization | Different analytical questions require different methods; DataLab is the shared analysis engine |
| 9–11 min | Care and referral modules | AI supports staff and service coordination; human review remains responsible for care decisions |
| 11–12 min | Evaluation and roadmap | The prototype is extensible; production deployment requires backend, governance and validation |

## What is actually computed in the prototype

- Synthetic datasets are generated locally in the browser from a reproducible seed.
- Classification comparison uses the DataLab Experiment engine and its stratified cross-validation workflow for Logistic Regression, Gaussian Naive Bayes and Random Forest.
- Regression uses the current multiple linear regression implementation.
- Clustering uses the current K-means implementation.
- Association analysis uses the current Apriori-style pairwise association implementation.
- Visualization uses the current DataLab chart functions.
- The DataLab also includes preprocessing, attribute selection, statistical methods, PCA and a Research Report Generator; available methods and limitations are described in the UI.

## What is simulated versus production-ready

| Capability | Current status |
|---|---|
| Synthetic cohort generation | Runs locally in the browser |
| Model training and evaluation | Runs locally in the browser on synthetic/imported data |
| Population and spatial dashboards | Prototype views; synthetic indicators must not be interpreted as real prevalence |
| Youth assessment and 8-colour workflows | Prototype forms and rule-based support; thresholds and pathways require formal approval |
| AI counselling | Demonstration interface; live secure voice/LLM integration must be separately configured and validated |
| Smart Care | Prototype workflow; device and responder integration require deployment and end-to-end testing |
| Evaluation Workspace | Embedded local demo workspace; not a secure multi-user research database |
| Cross-device shared records | Not implemented by browser-session Common Data Model |
| Production security and access control | Not yet production-ready |

## Important scientific and ethical caveats

- Synthetic prevalence, model scores, accuracy, AUC and clusters are not evidence about Thailand's population or an individual's health.
- A high-performing result on synthetic data is not clinical validation. Validate externally on representative, governed datasets.
- Do not use model predictions to diagnose, stigmatize, deny services, discipline or automatically refer an individual.
- Youth safeguarding, self-harm and urgent safety signals require approved protocols and human review.
- Before real deployment, implement authentication, role-based access, secure backend storage, audit logs, encryption, consent/assent, PDPA controls, data retention, backup/recovery, incident response and clinical/public-health governance.

## Development roadmap

1. Replace browser-only session storage with a secure backend and governed Common Data Model.
2. Add role-based accounts, organization/health-region scope, consent and audit trail.
3. Connect assessment, care plan, referral, follow-up and evaluation records through versioned APIs.
4. Add validated instruments, approved scoring rules and human-reviewed task queues.
5. Strengthen analytics with model cards, calibration, fairness, external validation, missing-data strategy and reproducible experiment registry.
6. Connect LINE/SMS, service directories, device gateways and responder acknowledgements through secure integrations.
7. Conduct usability, security, privacy, clinical/public-health and implementation evaluations before staged rollout.
