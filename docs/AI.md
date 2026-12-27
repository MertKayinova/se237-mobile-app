# Contribution record

## December 2026 • final work

**Tool and scope.** OpenAI ChatGPT / Codex (GPT-6) provided extensive assistance with design, TypeScript and Ionic implementation, tests, the browser walkthrough, UML, the report, README and preparation of a captioned demonstration. The student supplied the guide, requested the feedback check and chose to proceed with the guide while the detailed catalog was unavailable. The earlier M2 record is in [M2.md](M2.md).

**Design decisions.** The work translated the S3 headings into example rules. Prices, serving ratios, hold length, movement types, seed counts and batch membership are assumptions. The examples in the guide establish the beverage and combo checks. No independent match to the separate scenario catalog is claimed.

| Area | Proposal and decision | Verification |
| --- | --- | --- |
| Offline feedback | Extend a reload check to close the tab while the app server is unavailable. This discards the live React tree. | [Observed stock flow](OFFLINE.md) and [repeatable test](../e2e/offline-stock.e2e.ts). The local automated browser launch was blocked. |
| Duplicate cancellation | Reopen the cancelled order, then use a stale view to exercise the service guard. Extend the original automated cancellation case to rebuild the stored kitchen before retrying. | [Issue #2](https://github.com/MertKayinova/se237-mobile-app/issues/2), [offline ledger](OFFLINE.md) and the memory and JSON cancellation cases in operations.test.ts. |
| Order totals | Reuse the typed menu and policy. Aggregate the full recipe before stock changes because multiple lines can need the same ingredient. | Shared burger and combo, repeated coffee, half-up rounding in the menu and operations suites. |
| Storage | Reject separate writes for each affected row. A staged snapshot keeps failures from leaving partial deductions. | Injected storage failure, rejected second ticket, comparisons after reload. |
| Timing | Use an injected clock. Check an overdue hold on the next operation and allow explicit release. This avoids a background timer writing to storage. | Fake timestamps at exactly 15 minutes and one second beyond. |
| UI and delivery | Clear obsolete errors after editing the order or batch. Use saved data for the overview and show only completed sales as revenue. | Browser flow with one cancellation, two tickets in one batch and one completed sale. Captures in [screens](screens). |

**Sources.** SE 237 Project 04 term project guide, the instructor's feedback in issue #2 above and [issue #1](https://github.com/MertKayinova/se237-mobile-app/issues/1), local application output, [photo credits](PHOTOS.md), dependencies recorded in the npm lock file. Diagram exports use beautiful-mermaid. ReportLab was used for the PDF. The silent video combines application screenshots with captions and selected output from a clean run of all 48 tests using Pillow and FFmpeg. No claim of independent manual authorship is made for AI-assisted portions. No other code contributors were identified.
