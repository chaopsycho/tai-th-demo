# TAI-TH Demo

**Tobacco AI Intelligence Platform — public prototype**

This repository contains a static dashboard and an optional Node.js API for the AI-MI counseling prototype.

## Demo modules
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
