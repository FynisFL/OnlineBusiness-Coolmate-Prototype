# Coolmate Essentials Subscription 2.0 Prototype

A small, responsive research prototype for comparing three ways to buy everyday essentials:

1. Buy a bundle once.
2. Buy once and receive a reminder later.
3. Set up a subscription with a 3- or 6-month review, editable preferences, skip control, and manual order confirmation.

## Tech

- React 19 + TypeScript
- Vite 7
- Motion for React
- Lucide React icons
- CSS for the visual system

## Run locally

```bash
npm install
npm run dev
```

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
- Prototype choices are saved only in the participant's current browser. Use **Export test results** to download a CSV; nothing is transmitted to a server.
- Product imagery was cropped from the team's submitted Session 5 report for this prototype.
