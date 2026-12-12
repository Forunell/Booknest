# BookNest

**Demonstration Project · Appointment booking for a fictional barber studio**

A customer needs to see which times are still available and change a visit without calling the studio. BookNest carries the service, barber, duration and price through booking, simulated payment and rescheduling.

[Availability](docs/screenshots/02-time-desktop.png) · [Payment simulation](docs/screenshots/05-payment-desktop.png) · [Rescheduling](docs/screenshots/07-reschedule-desktop.png) · [Руководство на русском](README.ru.md)

<a href="docs/screenshots/01-services-desktop.png"><img src="docs/screenshots/01-services-desktop.png" width="560" alt="Service selection with durations, prices and a running booking summary"></a>

## Run and review

Use Node.js 24 and npm from the repository root.

```bash
npm ci
npm run dev -- --port 5173 --strictPort
```

Open [BookNest locally](http://127.0.0.1:5173/). The interface is in Ukrainian.

1. Select a service, barber and available time. Enter fictional contact details.
2. Try a payment simulation and inspect the [confirmation](docs/screenshots/06-confirmation-desktop.png).
3. Open **Мої записи**, move the visit to another slot and check availability again. The [demo administration view](docs/screenshots/04-admin-desktop.png) also lets you adjust the schedule.

## Implementation and QA

React, TypeScript and Vite power the interface. [Booking rules](src/domain.ts) and [browser storage](src/storage.ts) are separate from the [payment simulation](src/Payment.tsx).

Run `npm test`, `npm run lint` and `npm run build`. Browser scenarios use `npm run test:e2e` with the browser specified in [Playwright configuration](playwright.config.ts). See the [QA report](QA_REPORT.md) and [mobile layout](docs/screenshots/09-services-mobile.png).

Bookings stay in the current browser profile. The demo makes no charges, reserves no real appointments and provides no shared server-side calendar.
