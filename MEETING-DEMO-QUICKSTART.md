# TAI-TH Safety — Meeting Demo Quick Start

**Demo URL:** https://chaopsycho.github.io/tai-th-demo/?v=20261216-meeting

This is a guided demonstration of the TAI-TH Elderly Safety PWA. Use synthetic/demo records only.

## 1. Install the app

### Android (Chrome)
1. Open the Demo URL in Chrome.
2. Tap **ติดตั้ง TAI-TH Safety** if the install button appears.
3. Confirm **Install**. The TAI-TH Safety icon will appear with the other apps.

If Chrome does not show the install prompt, open the browser menu (⋮) and choose **Install app** or **Add to Home screen**, if offered.

### iPhone / iPad (Safari)
1. Open the Demo URL in Safari.
2. Tap **Share**.
3. Choose **Add to Home Screen**, then tap **Add**.
4. Launch TAI-TH Safety from the Home Screen.

### Laptop / desktop
Open the Demo URL in Chrome or Edge. Use the in-page install button or the browser's install control when offered.

## 2. Try the Smart Care simulation

1. Open **Smart Care & Safety Network** from the left navigation.
2. Find **Live Elderly Monitor**.
3. Choose a demo older-adult record, then try:
   - **จำลองเดินใน Safe Zone** — normal movement.
   - **จำลองออกนอกเส้นทาง** — geofence/wandering alert.
   - **จำลองหกล้ม** — fall event.
   - **จำลองชีพจรผิดปกติ** — heart-rate alert.
   - **จำลองสัญญาณหายใจผิดปกติ** — respiratory/SpO₂ alert.
4. Observe the status cards, event feed and notification center.
5. If the browser asks for notification permission, allow it to see browser notifications while the demo page is open.

## 3. What this meeting demo proves — and does not prove

- The installable PWA shell, app navigation and synthetic Smart Care workflows can be demonstrated.
- The Live Elderly Monitor values, GPS coordinates and incident triggers are simulations; no wearable is connected.
- Browser notifications from the simulation are not the same as background Web Push.
- Background Web Push requires the Smart Care API to be deployed with valid VAPID keys and operator configuration, plus a successful subscription on each device. Do not promise live push delivery until an end-to-end test has passed.
- Demo records are not suitable for clinical care. Do not enter names, phone numbers, national ID numbers, real addresses, medical records or other identifiable/sensitive data.

## 4. Suggested 5-minute demonstration

1. Install and launch the PWA.
2. Open Smart Care & Safety Network.
3. Trigger a wandering alert.
4. Trigger a fall alert.
5. Show the notification center and explain how the future responder workflow will accept, escalate and resolve incidents.

**Emergency disclaimer:** This prototype is not an emergency-response service. It does not diagnose cardiac arrest or apnea. Real emergencies must be handled through established emergency services and human responders without waiting for an app or AI.
