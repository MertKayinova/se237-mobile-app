Scenario: S3 — Food Ordering

# Bahçe Kitchen

An offline, single-device Ionic 8 app for SE 237. Browse the menu, adjust kitchen stock, place orders, start a prep batch and check completed sales. The interface uses English, prices in Turkish lira and quantities in g, ml or pieces.

**[Watch the demo on Google Drive](https://drive.google.com/file/d/1khAyXXNWwKjfcCiPrm8QlRWtMAVcalTd/view?usp=drive_link)** · 3 min 40 s · English captions, no audio

[Project report](docs/REPORT.pdf) · [Demo steps and timing](docs/DEMO.md) · [AI contribution](docs/AI.md) · [Photo credits](docs/PHOTOS.md)

The S3 feature headings come from the project guide. The separate Classroom catalog was inaccessible during development. The rules below are the working implementation. Exact catalog requirements still need comparison.

## Run

Use Node 22.12+ and npm. Run these commands from the repository root.

```sh
npm install
npm test
npm run build
npm run dev
```

With the Ionic CLI installed, `ionic serve` also starts the app. Alternatively run `npx @ionic/cli@7 serve`. The build checks strict TypeScript and creates the production files in `dist/`. Run `npx vite preview` after building to try the offline cache on localhost. Wait for the first load and service worker installation before trying a reload without the server. A secure context is required for service worker caching.

The app uses local images and browser storage. Use the same browser, host and port to retain history. A fresh origin starts with 8 menu items and 15 ingredients. There is no remote account, server database or cloud sync.

## Try the five features

1. **Menu.** Search for milk, try an unmatched search, then clear the filters. Open Iced latte and compare Regular with Large. A large drink uses twice the ingredients at 150% price. Combos use regular portions and cost 90% of their sum. Standard, Student and Staff charge 100%, 90% and 80% respectively. Every percentage calculation rounds half up to whole kuruş.
2. **Stock.** Inspect Milk under Low stock. Use 301 ml with 300 ml on hand and check that the rejection leaves the history empty. Restock 60 ml and reopen the page. Large latte now fits. Waste 60 ml to reproduce the inclusive threshold warning. See the [offline production check](docs/OFFLINE.md) for the avocado example and the duplicate cancellation check.
3. **Orders.** Open a menu item, add it to the basket and adjust quantities. Pricing applies to the current basket. Placement reserves all ingredients. Start prep within 15 minutes, mark ready and complete. Cancellation before prep or release of an overdue hold returns stock. A draft basket is temporary. Saved tickets keep their own prices and history.
4. **Prep.** Place two separate orders, then try to start a batch with only one. Select both to start together. Any invalid member rejects the entire group. Starting prep never charges stock twice.
5. **Overview.** Check active orders, completed sales, batch count, ingredient balances and availability. Reload twice and compare. Use one tab at a time. Clearing site data erases the local records.

## Screen gallery

| Menu | Serving details |
| --- | --- |
| ![Menu](docs/screens/menu.jpg) | ![Large latte](docs/screens/detail.jpg) |
| **Stock** | **Movement ledger** |
| ![Low stock](docs/screens/stock.jpg) | ![Milk ledger](docs/screens/ledger.jpg) |
| **Orders** | **Prep** |
| ![Order tickets](docs/screens/orders.jpg) | ![Preparation batch](docs/screens/prep.jpg) |
| **Overview** | **Phone layout** |
| ![Saved totals](docs/screens/overview.jpg) | ![Mobile menu](docs/screens/mobile.jpg) |

## Design and checks

| Diagram | View | Edit |
| --- | --- | --- |
| Class model | [SVG](docs/uml/classes.svg) | [Mermaid](docs/uml/classes.mmd) |
| Place order, including failure | [SVG](docs/uml/place-order.svg) | [Mermaid](docs/uml/place-order.mmd) |
| Package dependencies | [SVG](docs/uml/packages.svg) | [Mermaid](docs/uml/packages.mmd) |

- [Value, pricing and menu tests](tests/menu.test.ts) · [Repository and stock tests](tests/kitchen.test.ts) · [Order and batch tests](tests/operations.test.ts)
- Run the optional offline browser test with `npx playwright install chromium` followed by `npm run test:e2e`. It uses a separate browser context and a production preview on port 4183.
- [Earlier M2 notes](docs/M2.md) describe the milestone before order processing was added.
- Bonuses attempted: none.
