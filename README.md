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

The included GitHub Actions workflow builds and deploys the `main` branch. In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**. After the first successful run, GitHub shows the live page URL in the Pages settings.

## Research prototype notes

- This is a student concept prototype, not an official Coolmate checkout.
- The prices are proposed research prices based on the team's Session 5 report.
- No payment is collected and no order is sent to Coolmate.
- Prototype choices are saved only in the participant's current browser. Use **Export test results** to download a CSV; nothing is transmitted to a server.
- Product imagery was cropped from the team's submitted Session 5 report for this prototype.
