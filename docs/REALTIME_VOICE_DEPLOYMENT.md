# TAI-TH v0.8 — Realtime Voice API deployment

This repository uses GitHub Pages for the static UI and a separate Node.js service for private API credentials and Realtime session creation.

## Architecture

- Browser: captures microphone audio only after explicit consent and sends it to OpenAI Realtime over WebRTC.
- TAI-TH API: validates the selected Stage of Change/profile, creates a short-lived Realtime client secret, and returns that temporary secret. The permanent API key never leaves the server.
- OpenAI Realtime: speech-to-speech conversation using Thai instructions, MI/OARS guidance, Stage of Change adaptation, and a configured voice preset.
- The TAI-TH API does not write audio, transcripts, or chat content to a database or application logs. The browser does not write voice conversation content to localStorage/sessionStorage/IndexedDB. Text captions are held in page memory only and disappear when the page is closed or reset.

## Deploy the backend

1. Create an account/project with a Node.js hosting provider and connect this GitHub repository.
2. Create a web service using Node.js 20+; build command can be left blank (no runtime dependencies), start command: `npm start`, health check: `/health`.
3. Add server-side environment variables:
   - `OPENAI_API_KEY`: your OpenAI API key (secret; enter only in the host's secret settings).
   - `OPENAI_REALTIME_MODEL`: `gpt-realtime-2.1`.
   - `OPENAI_REALTIME_VOICE`: `ash` (selected preset; voice presentation may vary and is not a guaranteed gender identity).
   - `OPENAI_MODEL`: optional Responses API model for the separate text-chat route.
   - `ALLOWED_ORIGIN`: `https://chaopsycho.github.io` (exact origin, no trailing slash).
   - `PORT`: normally supplied automatically by the host.
4. Deploy and open `https://YOUR-API-HOST/health`. Confirm `ok: true` and `realtimeConfigured: true`.
5. Set the frontend API base URL in `index.html` before the app script runs:
   `window.TAI_TH_API_BASE = "https://YOUR-API-HOST";`
   Keep the origin only (no trailing slash). Commit the change and wait for GitHub Pages to publish.
6. Open the HTTPS GitHub Pages site, go to AI Counseling Center, read the consent notice, tick the consent checkbox, and start a voice session. Allow microphone access.

## Security and privacy boundaries

- Never put `OPENAI_API_KEY` in `index.html`, GitHub Pages settings exposed to the client, or a public repository.
- The short-lived Realtime client secret is intentionally returned to the browser; it is not the permanent API key.
- The voice path is not stored by TAI-TH, but audio is transmitted to OpenAI to provide the service. Review the applicable OpenAI API data controls, institutional ethics approval, consent language, and data-processing terms before any real participant use. Do not promise that third-party processing means zero provider-side retention.
- No login/authentication or participant-level authorization is implemented in this prototype. Rate limiting is a basic in-memory safeguard and is not a substitute for production-grade abuse controls.
- Do not collect names, national ID numbers, addresses, or other direct identifiers in voice sessions.
- The Evaluation Workspace at `v0.6/index.html` remains a separate localStorage-based demo. Do not enter real participant or clinical data there.
- The safety prompt and server phrase screen are safeguards, not validated suicide, medical, or clinical risk assessments. A human escalation pathway and clinically reviewed Thai scripts are required before field use.

## Troubleshooting

- `503`: set `OPENAI_API_KEY` on the backend host and redeploy.
- `403`: verify `ALLOWED_ORIGIN` exactly matches `https://chaopsycho.github.io`.
- `502`: verify Realtime API access, model availability, billing, and model name.
- Microphone blocked: use HTTPS and grant microphone permission in browser/site settings.
- No audio: check device output volume and browser autoplay permission; try Chrome or Edge.
- Free hosting may sleep or cold-start; a production research service needs an always-on instance, authentication, monitoring, and a reviewed privacy/security architecture.

## Local run

```bash
cp .env.example .env
# Set OPENAI_API_KEY and other values in .env locally.
npm start
``

The API listens on port 8787 by default.
