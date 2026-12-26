# Production check • Issue #1

On 26 December 2026 a manual browser run used a fresh origin at 127.0.0.1:4197. After the initial production load and reload, the Vite preview process was stopped. A separate HTTP request confirmed connection refused. The server stayed down through the following steps.

1. Reload from the offline cache. Avocado toast was unavailable. It required 90 g and the kitchen held 60 g. Avocado had no history.
2. In Kitchen stock → Avocado, save Restock 30 g with the note “Morning delivery”. One movement appeared at 21:24:00 local time. The balance reached 90 g and the toast showed In stock.
3. Close the tab and open the same URL in a new tab. The toast still showed In stock with 90 g needed and 90 g present. The single history row matched exactly, including the note, time, +30 g and balance. The low-stock warning remained correct because the threshold is 150 g.

This tests loss of access to the app server, with the same browser profile. Clearing site data removes offline data.

## Repeat

Run `npm run build` and `npx vite preview --host 127.0.0.1 --port 4197` on an unused origin and follow the steps above. For an automated Chromium check run `npx playwright install chromium` then `npm run test:e2e`. The test switches its isolated context offline and checks that the new navigation was served by the service worker.

OpenAI Codex assisted with the flow, test implementation and browser verification. A tab close and reopen was chosen over checking the live page alone to discard in-memory UI state. The evidence above is from the manual run. The separate Playwright launcher was blocked on the development host.

## Regression check with the order journal

After the storage change, the production build from code commit 6b3a7e4 was opened at a fresh origin on port 4226. After the initial load, the server was stopped and connection refusal was verified. The browser reloaded, recorded a 30 g restock and closed the tab. Reopening the address in another tab restored both the available toast and the identical single entry at 21:39:33 local time.

With the server still down, placing one toast reserved the entire 90 g. Reloading showed an unavailable toast and a saved 220 lira ticket. Cancelling that ticket and reloading restored availability. The three ledger balances in chronological order were 90 g, 0 g and 90 g, with the same ticket ID on the final two rows. No additional seed records appeared.
