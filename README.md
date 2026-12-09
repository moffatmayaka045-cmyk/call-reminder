# Callback Desk

Voice-driven promise-to-pay reminder app for debt recovery agents.
Say the customer's number, name, amount and the time they promised to pay.
The app saves it and rings an alarm with Call and WhatsApp buttons when it is due.

## Run
- Install dependencies with `npm install`, then start the local development server with `npm run dev`.
- In the Firebase console for project `date-8e5b5`, enable Email/Password in Authentication -> Sign-in method and create a Firestore database.
- In Firebase Console -> Project settings -> Cloud Messaging, create a Web Push certificate key pair and paste its public key into `vapidKey` in `config.js`.
- In Firestore -> Rules, keep your existing rules and add the owner-only reminder and `pushTokens` rules from [`firestore.rules`](./firestore.rules). The repository file shows the app-specific rules; don't replace unrelated rules in a project that already uses Firestore for other features.
- Deploy the collection-group index with `firebase deploy --only firestore:indexes`.
- Install the Firebase CLI, sign in, and deploy the scheduled function:
  `npm install --global firebase-tools`
  `firebase login`
  `npm --prefix functions install`
  `firebase deploy --only functions:sendDueReminders`
- Scheduled Cloud Functions require the Firebase Blaze billing plan. The function checks due reminders about once a minute and sends a push notification to devices where that user enabled alerts.
- Build the site with `npm run build`, then host the contents of `dist/` over HTTPS. The service worker must be available at the same site path as the app.
- Sign in on each device and click **Enable background alerts**, then allow notifications. On iPhone or iPad, first add the site to the Home Screen and open it from there; iOS only supports web push for installed web apps. The notification stays visible until dismissed and requests vibration where supported, but the browser and operating system control banners, vibration, and sound. Allow banners and sounds for the browser or installed app in the device’s notification settings; web notifications cannot force a full-screen alarm or repeated alarm sound. This works while the site is closed as long as the device is online and its browser/OS permits background notifications. Devices that are powered off or offline can only receive notifications after reconnecting.

## Where to edit
- `config.js`: Firebase web app configuration
- `firestore.rules`: example app rules for reminders and notification tokens
- `functions/index.js`: scheduled push-notification sender
- `firebase-messaging-sw.js`: displays push notifications while the page is closed
- `index.html`:
- parseSpeech / parseWhen: understanding the spoken number, name, amount and time
- rec.lang: voice language (en-KE, sw-KE)
- waLink: WhatsApp message text
- intl: phone number formatting (+254)
- ring / beep / tick: alarm behaviour
- CSS variables at the top: colours

Sign in on each computer to access the same reminders. Each account can read, change, and delete only its own reminders. Background push must be enabled separately on each device. Reminders saved by the older browser-only version remain in that browser and are not automatically uploaded to an account.
When creating an account, enter an agent name; the app displays that name rather than the account email.
Use **Copy number** on a reminder or its alert to copy the saved phone number for pasting into the official calling portal.
