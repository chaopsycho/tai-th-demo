# TAI-TH Demo

**Tobacco AI Intelligence Platform — public prototype**

This repository contains a static dashboard and an optional Node.js API for the AI-MI counseling prototype, with youth tobacco care coordination and area-level spatial 8-color analytics.

## Meeting demo — install TAI-TH Safety\n\nFor a participant-ready installation walkthrough and a 5-minute Smart Care simulation script, see [MEETING-DEMO-QUICKSTART.md](./MEETING-DEMO-QUICKSTART.md). The installable PWA is served from the GitHub Pages demo URL. Background Web Push remains conditional on backend/VAPID setup and end-to-end testing.\n\n## Demo modules
1. Executive Overview
2. Population Analytics
3. AI / ML Laboratory
4. Risk Segmentation (K-means)
5. Interactive Risk Prediction
6. Data Dictionary
7. AI Counseling Center — MI-style chat UI, personalized risk/stage profile, and video storyboard library

## AI-MI architecture

- `index.html`: static GitHub Pages front end. The counseling UI sends messages to a configurable API base URL using `window.TAI_TH_API_BASE`.
- `server.mjs`: stateless Node.js backend. It calls the OpenAI Responses API; the API key stays on the server.
- The backend injects the upstream risk tier, product type, use frequency, Stage of Change, and recent chat turns into the MI conversation context.
- A conservative phrase screen diverts selected self-harm and acute physical-symptom disclosures; the backend also checks moderation self-harm categories and routes flagged messages to an urgent human-referral message before generating a counseling reply.
- The backend does not persist chat messages. Requests use `store:false`.

## Run the API locally

Requires Node.js 20 or newer.

```bash
cp .env.example .env
# Edit .env and set OPENAI_API_KEY on your own computer.
npm start
```

The API listens on port 8787 by default. Check `http://localhost:8787/health`.

To connect a locally served front end, serve the static files on a local web server and set the browser variable `window.TAI_TH_API_BASE = "http://localhost:8787"` before the page's application script. For a hosted front end, set it to the deployed API origin and configure the backend's `ALLOWED_ORIGIN` to the exact GitHub Pages origin.

## Deployment requirements

GitHub Pages cannot run this Node API. Deploy `server.mjs` to a Node-compatible hosting service and configure these environment variables in that service:
- `OPENAI_API_KEY` — secret, server-side only
- `OPENAI_MODEL` — optional model override (default in this prototype: `gpt-6.2-astra`)
- `ALLOWED_ORIGIN` — exact public front-end origin, e.g. `https://chaopsycho.github.io`
- `PORT` — usually supplied by the host

Do not commit `.env`, expose the key in browser JavaScript, or paste the key into chat. The API key and a deployed backend are required before live LLM conversation will work.

## Safety and clinical limitations

- The chatbot is an educational behavior-change support prototype, not a clinician, diagnosis, treatment, or emergency service.
- The phrase screen and moderation check are basic safeguards only; they are not validated suicide, medical, or clinical risk assessments and can miss indirect, ambiguous, or context-dependent disclosures. A human-reviewed escalation pathway is still required.
- Before real-world use, implement human escalation workflows, clinically reviewed Thai safety content, stronger risk detection and testing, age-appropriate consent, privacy/security review, rate limiting, monitoring, and an evaluation protocol.
- The risk tier is passed from the upstream system; this prototype does not independently validate or calculate a person's clinical risk.
- Video cards are storyboard previews only; no actual video files or streaming are connected.

## Synthetic data and model limitations

- All dashboard records, counts, rates, charts, and metrics are synthetic demonstration data, not Thai national estimates.
- In-browser models and calculations are illustrative, not validated or calibrated clinical/public-health prediction tools.
- Do not use this demo for individual clinical decisions, diagnosis, or operational public-health decisions.
- Production deployment requires approved datasets, governance, privacy/security controls, model validation, bias assessment, and independent evaluation.


## TAI-TH Evaluation Workspace (v0.6)

The Evaluation Workspace is integrated into the main demo navigation and is also available at [v0.6/index.html](./v0.6/index.html).

Features include pseudonymous participant registry, baseline/post/month 1/3/6/12 assessments, AI-MI session tracking, MI quality review, basic data-quality checks, and CSV/JSON exports.

**Demo safety:** This is a browser-local prototype using localStorage. Use synthetic/demo data and fictional Study IDs only. Do not enter identifiable or sensitive research participant information. It is not a secure research database or clinical decision system. Automated MI counts are descriptive proxies, not validated MI fidelity measures.


## TAI-TH v0.8 — Realtime AI Voice Agent

The AI Counseling Center now includes a real speech-to-speech voice path using OpenAI Realtime over WebRTC. The browser obtains a short-lived client secret from the Node.js backend; the permanent API key remains server-side. Thai voice instructions apply MI/OARS and adapt the conversation to the selected Stage of Change. The configured voice preset is `ash`.

**Deployment is separate from GitHub Pages.** GitHub Pages hosts only the static frontend. Deploy `server.mjs` to a Node.js host, set `OPENAI_API_KEY`, `OPENAI_REALTIME_MODEL`, `OPENAI_REALTIME_VOICE`, and `ALLOWED_ORIGIN`, then the frontend is preconfigured for `https://tai-th-api.onrender.com`; if the host assigns a different domain, set `window.TAI_TH_API_BASE` in `index.html` to the deployed API origin. See [Realtime voice deployment guide](./docs/REALTIME_VOICE_DEPLOYMENT.md) and [Render Blueprint](./render.yaml).

**Privacy:** TAI-TH does not persist voice audio or transcript to its server or browser storage; transcript captions exist only in page memory. Audio is transmitted to OpenAI for processing, so review applicable provider data controls, institutional ethics approval, and consent before real participant use. The Evaluation Workspace remains a separate localStorage demo and must not contain real participant/clinical data.

The voice agent is a research prototype, not a clinical service. Safety prompts and phrase screening are not validated clinical assessments; human escalation, authentication, monitoring, and privacy/security review are required before field deployment.


## Youth Tobacco Care Pathway
- Uses pseudonymous case codes only in the prototype. Do not enter names, student IDs, telephone numbers, school names, exact addresses, or other identifying details.
- The 8-color youth triage is an operational proposal, not an official validated clinical instrument or an approved official PBRI/SoBCh threshold. Current use frequency, dual use, craving, complexity, and urgent safety flags determine service intensity. Clinical, youth-protection, consent, and safeguarding experts must review and validate it before field use.
- Referral records and follow-up entries are held only in browser memory for the current session and can be exported as CSV. They are not transmitted to a real professional or persisted to a secure clinical database.
- The AI-MI handoff opens the existing counseling page. AI is not a substitute for a trained counselor, clinician, or emergency response.
- The prototype includes outcome fields for new initiation among baseline never-users, 7/30-day self-reported abstinence, use days in the last 30 days, service uptake, and follow-up retention at 1, 3, 6, and 12 months.
- The prototype links to the Thailand National Quitline 1600 public counseling service and the U-Refer portal for registered referring organizations. Public information currently describes free counseling through 1600; check the official service page for current hours. U-Refer requires organization/referrer registration and offers referral and feedback reporting. The local TAI-TH referral record itself is not submitted automatically to U-Refer. Real system-to-system expert access still requires a verified service directory, authenticated referral endpoint, role-based access, encrypted storage, consent/assent workflows, audit trail, response-time SLA, and a tested escalation pathway. Do not treat the local demo queue as a live referral service.

## Spatial 8-Color Situation Map
- Import only aggregated area-level CSV data with one row per area and period. Required columns: `period, province, district, lat, lon, screened, current_users, cigarette_users, vape_users, dual_users, referred, referral_completed`.
- `lat` and `lon` must be area centroid coordinates. Never import individual/patient coordinates or small-cell data that could identify a young person.
- Map uses OpenStreetMap tiles and Leaflet; network access to the tile/CDN hosts is required. The current map displays centroid markers, not administrative polygons.
- Area criteria are configurable and provisional: White 0%; Light Green >0–<1%; Dark Green 1–<3%; Yellow 3–<5%; Orange 5–<Red threshold; Red at/above Red threshold; Black at/above Red threshold with the configured relative increase versus the prior period; Grey for inadequate denominator, invalid coordinates, or incomplete data. These are initial operational thresholds, not official SoBCh criteria; agree local baselines and minimum denominators before interpretation.
- The area map supports a PBRI operating cycle: Participation (young people, families, schools, communities co-design action); Bonding (trust, non-stigmatizing relationships and supportive environments); Responsibility (named college/primary-care/community case owners and referral follow-through); Integrity (privacy, evidence, consent and transparent reporting). The official PBRI Model describes Participation, Bonding, Responsibility and Integrity; the Institute's established traffic-light health screening is 7 colors for NCD care. The 8-color tobacco/youth scheme here is a project-specific extension, not an official PBRI/SoBCh classification. Confirm institutional definitions and thresholds with the responsible SoBCh team before field use or external publication.
- Spatial calculations run in the browser. The app does not currently store or synchronize area datasets on the backend.


## Smart Care & Safety Network (elderly care prototype)

- The module supports a pseudonymous elderly registry, wearable event intake, an incident queue, an Incident Command Map, community responder availability/GPS updates, escalation, and event closure.
- Backend endpoints, device gateway credentials, PostgreSQL, LINE Messaging API, Twilio SMS, and browser push are optional integrations. See [Smart Care integration guide](./SMARTCARE-INTEGRATION.md) and [Render Blueprint](./render.yaml).
- A responder can use the Live Integration Gateway on an HTTPS device to update availability and GPS. The location must be explicitly permitted by the responder and is considered fresh for dispatch for 5 minutes. Nearest responder ranking uses straight-line distance only; it does not calculate road distance or ETA.
- Wearable vendors must map their signed webhook payloads to the normalized schema or use the documented flespi/Wonlex adapter. Confirm exact device model, firmware, mobile network support, and payload fields before procurement or pilot use. Do not expose device or operator tokens in the browser.
- Safety routing: violence events are not automatically dispatched to community volunteers. Breath/SpO₂ events are routed only to responders configured as clinical/health staff; operators must still contact 1669 when warranted. The app does not call emergency services.
- Without PostgreSQL, events are stored in process memory and disappear on restart. Responder roster, availability, and push subscriptions are also currently process memory. Authentication is token-based for this prototype and is not a complete user/role system.
- This is not ready for real patient data or 24/7 emergency operations. Before field deployment, add persistent responder/subscription storage, individual user authentication and role authorization, audit trails, encryption, consent and ethics approval, retention/deletion controls, vendor signature verification, alert threshold validation, uptime monitoring, failover, and a staffed escalation protocol. Wearable measurements are signals for human assessment, not diagnoses.


## Youth Integrated Intelligence & Care Platform

The **Youth Intelligence Hub** connects the youth assessment domains through a shared in-session state and provides a cross-module context view. The current prototype includes live updates within the same browser session, a shared context strip, youth risk-behavior fields (sexual-health counselling prompt, substance use, weapon carrying, fighting/current safety), protective-factor capture, and explicit handoffs to Youth Tobacco Care and Comorbidity. See [Youth Integrated Architecture](./docs/YOUTH_INTEGRATED_ARCHITECTURE.md) for the domain map, LPA/LCA plan, 8-color care-response principles, safeguards, and production roadmap.

**Important boundary:** this is not yet a multi-user real-time system or a persistent case-management database. LPA/LCA requires an appropriately sized, governed cohort dataset; one case cannot be assigned a latent class. The 8-color scheme is a proposed human-reviewed service-response framework, not a validated diagnostic scale or an official 8-color SoBCh standard. Use synthetic data only in this public prototype.
