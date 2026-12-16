# Coolmate Essentials Subscription 2.0 Prototype

A small, responsive research prototype for comparing three ways to buy everyday essentials:

1. Buy a bundle once.
2. Buy once and receive a reminder later.
3. Set up a subscription with a 3- or 6-month review, editable preferences, skip control, and manual order confirmation.

The checkout shows the package, optional schedule, demo payment method and final review on separate screens. **Đơn và lịch** opens locally saved orders, previews scheduled reminders and exports an optional calendar event (.ics). Notifications can be handled by the calendar app after import.

## Tech

- React 19 + TypeScript
- Vite 7
- Lucide React icons
- CSS for the visual system

## Run locally

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite to view the live development build.

## Build

```bash
npm run build
```

## Deploy to GitHub Pages

This repository publishes the `main` branch from its root. The root `index.html` redirects visitors to the compiled site in `dist/`. After changing the app, run `npm run build` and commit the updated `dist/` folder as well as the source files.

## Research prototype notes

- This is a student concept prototype, not an official Coolmate checkout.
- The prices are proposed research prices based on the team's Session 5 report.
- No payment is collected and no order is sent to Coolmate.
- Prototype choices are saved in the current browser. Use **Tải kết quả thử** to download a CSV. If browser storage is unavailable, download the CSV before closing or reloading the page.
- The banner photo is from [Coolmate’s Cotton 220GSM product page](https://www.coolmate.me/product/ao-thun-100-cotton-220gsm). The combo thumbnails come from the team’s Session 5 report.

Visual reference: [Coolmate](https://www.coolmate.me/), including the [Coolmate wordmark image](https://www.coolmate.me/images/logo.png) used to identify the brand studied. Plus Jakarta Sans is distributed under the SIL Open Font License.

## Subscription demo

Select a bundle in the comparison table, then choose a purchase method. The preferences step stores size and colour by product category. Basic omits T-shirts. In **Đơn và lịch**, open **Quản lý gói** to edit the next package, change preferences, skip or restore one cycle, simulate the review date, confirm renewal, or cancel. Confirming creates a linked receipt. Changes to the next period leave past receipts intact.

The history and CSV cover saved choices and actions, including edits, skips, restores, cancellations and linked renewals. Older receipts may lack these events. A simulated date does not change the device clock or initiate payment. Calendar files already imported into other apps must be updated manually.
