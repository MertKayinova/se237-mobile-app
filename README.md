Scenario: S3 — Food Ordering

# Bahçe Kitchen

An offline, single-device restaurant app for SE 237. The M2 scope is a searchable menu and a kitchen stock ledger.

## Setup

Use Node.js 22.12+ and npm. Run `npm install`, then `npm run dev` or `ionic serve` with Ionic CLI 7 installed. Run `npm test` for headless tests and `npm run build` for strict type checking and the production build.

## Working rules

- Calculate in whole kuruş. A drink's size affects both its price and recipe.
- A combo shares ingredients across its components. Compute total ingredient needs before checking stock.
- A rejected stock change must preserve both the quantity and the movement history.
- Keep the menu and stock on this device across reloads.

These are working assumptions from the project guide. Exact S3 catalog requirements still need checking.

## AI contribution

OpenAI ChatGPT (Codex) assisted with setup, implementation and verification based on the course guide. See the milestone notes for scope and checks.
