# Callback Desk

Voice-driven promise-to-pay reminder app for debt recovery agents.
Say the customer's number, name, amount and the time they promised to pay.
The app saves it and rings an alarm with Call and WhatsApp buttons when it is due.

## Run
- Host on GitHub Pages: Settings -> Pages -> deploy from main branch (HTTPS is needed for the microphone).
- Open the page in Chrome or Edge, tap "Turn on alerts", and keep the tab open.

## Where to edit (all in index.html)
- parseSpeech / parseWhen: understanding the spoken number, name, amount and time
- rec.lang: voice language (en-KE, sw-KE)
- waLink: WhatsApp message text
- intl: phone number formatting (+254)
- ring / beep / tick: alarm behaviour
- CSS variables at the top: colours

Data is stored in the browser (localStorage) on each device.
