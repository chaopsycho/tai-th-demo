# TAI-TH Elderly Safety PWA Setup

## What is included in this prototype
- Installable web-app metadata via `manifest.webmanifest`.
- TAI-TH Safety app icon.
- Service worker registration scoped to the GitHub Pages project path.
- A small offline app shell cache for the main page, manifest, icon and Smart Care integration script.
- Web Push event handling and notification-click navigation.
- An install button in the web UI. On iOS, use Share → Add to Home Screen.

## Important: installability is not the same as live push
The PWA can be installed after the updated GitHub Pages site is deployed and opened over HTTPS. Browser Push still requires a deployed Smart Care API, valid VAPID keys, a responder account, and a successful subscription. The static GitHub Pages site cannot send push messages by itself.

## Configure the Smart Care API
Use the existing `server.mjs` service and `render.yaml` deployment configuration. Set the following environment variables in the backend hosting provider:
- `SMARTCARE_APP_TOKEN`: long, random operator token.
- `SMARTCARE_DEVICE_TOKEN`: separate token for the wearable gateway.
- `DATABASE_URL`: PostgreSQL connection string (recommended; without it, event persistence is not durable).
- `SMARTCARE_RESPONDERS_JSON`: synthetic responder roster for demonstration, then replace with governed responder records.
- `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`: Web Push credentials.
- `DATABASE_URL`: required for durable Push subscription storage across service restarts; without it, subscriptions remain in memory only.
- Optional notification providers: LINE and Twilio variables documented in `SMARTCARE-INTEGRATION.md`.

Generate a VAPID key pair in a trusted development environment using the `web-push` package:
```bash
npx web-push generate-vapid-keys
```
Keep the private key only in the backend environment. Never place it in GitHub Pages code or the manifest.

## Connect the installed app
1. Deploy the backend and confirm `GET /api/smartcare/status` reports `webPushConfigured: true` and `pushSubscriptionStorage: PostgreSQL persistent storage`.
2. Open TAI-TH over HTTPS and install it on the caregiver/responder device.
3. In Smart Care & Safety Network → Live Integration Gateway, enter the backend API URL, operator token and VAPID public key.
4. Connect to the backend, select the responder ID, then choose **เปิดรับ Browser Push** and approve the browser permission.
5. Trigger a synthetic test event and confirm it appears in the backend event queue and on the subscribed device. Re-register a device after changing its browser/site data; expired endpoints (HTTP 404/410) are removed automatically when delivery is attempted.

## Platform notes
- Android/desktop Chromium: use the in-app install button when the browser offers installation.
- iPhone/iPad: open the site in Safari, tap Share, then Add to Home Screen. Push support depends on iOS version and the installed Home Screen web app.
- Browser notification permission must be granted. Device power-saving, network loss, revoked permission and expired subscriptions can delay delivery.
- The service worker caches a limited app shell; live API requests and maps still require connectivity.

## Safety, privacy and production gate
This remains a technical prototype. Do not enrol real older adults or store identifiable health/location data until the service has named-user authentication, role-based access, consent and caregiver authorization, encryption in transit/at rest, durable database-backed subscriptions and responder roster, audit logs, retention/deletion controls, monitoring, backup/recovery, security review and incident-response procedures. Validate the wearable, fall algorithm, physiological sensors, alert latency, missed-alert rate and false-alarm rate in a governed study. Heart-rate or SpO2 readings alone do not diagnose cardiac arrest or apnea. Emergency situations must not wait for an app notification or AI classification; contact emergency medical services when clinically indicated.
