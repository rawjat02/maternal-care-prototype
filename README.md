# Maternal Care — ASHA Visit Assistant (Demo Prototype)

A clickable, front-end-only prototype of the "Maternal Care in Rural India" Figma
designs, built for stakeholder/interview demos. No AI or voice API is called —
every "AI" moment is scripted and timed to feel live, so the demo costs $0 to run.

## Run it

```bash
npm install
npm run dev
```

Open the printed `localhost` URL. Best viewed at phone width (it's wrapped in a
phone frame automatically).

## Run it with Docker

No API keys or `.env` needed — the whole app is static front-end.

```bash
docker compose up --build
```

Then open http://localhost:3000.

## What's real vs. faked

- **Real:** navigation, state (visits, checklist progress), the recording timer,
  the live waveform (driven by your actual microphone via Web Audio when you grant
  mic permission — falls back to a randomized animation if you don't), online/offline
  simulation, photo upload (reads real files from disk into the UI).
- **Faked (Wizard-of-Oz):** the "AI" checklist detection, the tablet-dosage
  suggestion, and the "ask her to visit the CHC" action item are pre-written per
  patient in `src/data/script.ts` and revealed on a timer while recording — no
  speech-to-text or LLM call happens.

## Demo tips

- Click the **Connected / Offline** pill in the top-right status bar at any time
  to simulate losing/regaining connectivity. Saving a visit while "Offline" shows
  the "waiting for network" story; toggling back online auto-syncs it after ~2s,
  exactly like the Figma offline-mode screens.
- The recording screen auto-advances: checklist (0–8s) → tablet suggestion
  (8–20s) → CHC-visit action item (20s+). Let it run while you talk through the
  demo, or click "Mark as done" to interact with it directly.
- Each patient on the home screen opens the same flow; `urmi-devi` and
  `meena-rani` have bespoke scripted content, everything else falls back to a
  generic script (see `src/data/script.ts`).

## Customizing the script

Edit `src/data/script.ts` to change what the "AI" says per patient, and
`src/data/patients.ts` to change the roster, stats, or photos.

## Deploying (optional, free)

```bash
npx vercel        # first run: opens browser to log in / link project
npx vercel --prod # promotes to a public shareable link
```

## Stack

Vite + React + TypeScript + Tailwind CSS v4 + React Router + Zustand +
lucide-react icons. No backend, no API keys, nothing to pay for.
