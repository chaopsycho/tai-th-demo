# TAI-TH Smart Care API (prototype integration)

## Endpoints
- `GET /api/smartcare/status` public configuration status (no personal data).
- `POST /api/smartcare/device/ingest` wearable gateway webhook; requires `Authorization: Bearer SMARTCARE_DEVICE_TOKEN`.
- `GET /api/smartcare/events` and operator event actions require `SMARTCARE_APP_TOKEN`.
- `POST /api/smartcare/events` create an operator-entered event.
- `POST /api/smartcare/events/:id/accept|progress|resolve` update dispatch status.
- `POST /api/smartcare/events/:id/escalate` notify the next eligible responder who has not already been contacted for this event.
- `POST /api/smartcare/responders/:id/availability` update responder availability/location.
- `POST /api/smartcare/push/subscribe` accepts a Web Push subscription.

## Wearable webhook payload
```json
{
  "patientCode": "EL-001",
  "deviceId": "vendor-device-001",
  "type": "fall",
  "zone": "ชุมชน A",
  "lat": 13.7563,
  "lon": 100.5018,
  "telemetry": {"heartRate": 112, "spo2": 91, "battery": 74, "fallDetected": true}
}
```
Supported event types: `wander`, `fall`, `heart`, `breath`, `sos`, `violence`, `offline`. Vendor integrations must map vendor-specific webhooks into this normalized schema and must validate signatures at the gateway.

## Community dispatch
Set `SMARTCARE_RESPONDERS_JSON` to an array of responders with `id`, `role`, `zone`, `available`, optional `lat`, `lon`, `lineUserId`, and `phone`. A responder should use the Live Integration Gateway on their own HTTPS-enabled device to update availability and GPS; browser permission is required. GPS updates are considered fresh for dispatch for **5 minutes**. Coordinates without a fresh timestamp are not used for nearest-GPS dispatch or shown as a live responder marker. If the incident has no GPS fix, the system only considers available responders in the same zone; it does not silently choose a random responder elsewhere. When GPS is available, dispatch ranks fresh, active, available responders by straight-line distance (not road distance or ETA). The selected responder is notified through configured LINE, SMS, and/or browser push channels. The event records dispatch attempts and notification-provider results. If there is no acceptance, an authenticated operator can call `POST /api/smartcare/events/:id/escalate` or use the 'แจ้งคนถัดไป' control to contact the next eligible responder without repeating prior attempts.

**Safety routing:** `violence` events are never auto-dispatched to community volunteers; they require direct escalation to appropriate emergency/police services. `breath` events are routed only to available responders whose configured role identifies them as clinical/health staff; the operator must still contact 1669 when the situation warrants it. The platform does not call emergency services automatically. Other event types use the normal community dispatch rules.

## Notification providers
- LINE Messaging API push: configure `LINE_CHANNEL_ACCESS_TOKEN` and responder `lineUserId`.
- SMS: configure Twilio account SID, auth token, sender number, and responder phone.
- Browser push: configure VAPID keys and subject; register subscriptions via the authenticated subscribe endpoint.

## Important prototype limitations
When `DATABASE_URL` is configured, event records are stored in PostgreSQL. Without it, the API falls back to in-memory storage; events disappear on restart and do not support multi-instance consistency. Responder roster/availability and browser push subscriptions are currently process memory and should be moved into PostgreSQL before multi-instance production. The current dispatch distance is straight-line distance, not road distance or ETA. The browser location update requires explicit device permission and HTTPS. It is not production-ready for patient data. Before clinical/community deployment add PostgreSQL persistence, user/role authentication, audit trails, encryption, retention controls, consent and ethics review, vendor webhook signature validation, monitoring, incident response, failover, and clinical validation of all alert thresholds. Wearable readings are signals for human assessment, not diagnoses. Do not automatically dispatch volunteers into violence or unsafe scenes.

## Wonlex + flespi adapter
Recommended technical pilot candidate: a Wonlex Senior GPS Watch connected through flespi. flespi documents a Wonlex protocol decoder with GPS coordinates, heart rate, SpO2, fall alarm, abnormal heart-rate alarm, SOS and geofence fields, plus REST API access. Verify exact model/firmware support with the seller before procurement.

Configure `SMARTCARE_FLESPI_TOKEN` as a dedicated random bearer token and `SMARTCARE_DEVICE_MAP_JSON` to map each device `ident`/IMEI to a pseudonymous `patientCode` and zone. Never put patient names or national IDs in this mapping. Create a flespi HTTP stream subscribed to the Wonlex device(s). Set the stream URI to `https://YOUR-API/api/smartcare/integrations/flespi`, configure the custom Authorization header as `Bearer <SMARTCARE_FLESPI_TOKEN>`, and send the decoded message JSON array. The endpoint accepts the batch-array format used by flespi HTTP streams.

The adapter maps `position.latitude/longitude`, `heart.rate`, `blood.oxygen.saturation`, `battery.level`, `fall.alarm.status`, `heart.rate.abnormal.alarm`, `sos.alarm`, and `geofence.alarm`. It creates an event only when an alarm flag is present; raw HR/SpO2 values are not independently diagnosed or thresholded. Confirm actual payload keys with sample data from the exact device firmware.

Flespi plan/pricing, device purchase price, Thai LTE band support, warranty, battery life and exact model/firmware support must be confirmed before purchasing. Do not expose webhook tokens in the browser.
