Scenario: S3 — Food Ordering

# Bahçe Kitchen

An offline, single-device Ionic 8 app for SE 237. This M2 version covers the menu (F1) and kitchen stock (F2), including the underlying domain model. The interface uses English, prices in Turkish lira and quantities in g, ml or pieces.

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

## Try F1 and F2

1. On a fresh origin, search for **milk**. Open **Iced latte**. Regular costs ₺120 and needs 180 ml of milk. Large costs ₺180 and needs 360 ml. Initially only 300 ml are available, so Large shows a shortage. Try an unmatched search and clear the filters.
2. In **Kitchen stock**, select **Low stock** and open **Milk**. Choose **Use**, enter 301 and save. Expect a rejection, a 300 ml balance and no history entry.
3. Choose **Restock**, enter 60 and save. Expect a 360 ml balance, one new movement and the low-stock alert to clear. Reload twice. Confirm the balance and that no records were duplicated. The large latte is now available.
4. Choose **Waste** and enter 60. The alert returns at exactly 300 ml. Check that both successful changes show their timestamps and balances.
5. Try the **Vegetarian** and **In stock** filters together. Compare the standard, staff and student prices. The burger combo costs ₺441 before a customer discount.

## Scope and assumptions

The course project guide identifies the S3 focus and suggests tests for a sized beverage and a combo. The detailed Classroom catalog was unavailable during implementation. The following decisions are provisional pending comparison with that catalog.

- Dish, Beverage and Combo extend MenuItem. The second value object is Quantity. Regular drinks have a large option with double ingredients and 150% of the price. A combo uses regular servings at 90% of their combined price.
- Standard pricing preserves the price. Student and staff pricing take 10% and 20% off respectively. Positive half-kuruş ties round up at each scale operation, first for the item, then for the selected policy.
- Restock adds units. Use and Waste subtract whole units. Zero balance is allowed. A low-stock alert appears at or below the ingredient threshold. A failed operation must leave both the balance and the history untouched.
- The sample recipes, seed counts, thresholds, units, pricing and movement names are project choices. Check them against the official S3 requirements before relying on them for assessment.

Order placement, prep batches and the final dashboard are outside this M2 version. This is a single-tab prototype. Storage is local to one origin, with no concurrent write coordination.

## Design and verification

- [Class diagram](docs/uml/classes.svg) · [Editable Mermaid](docs/uml/classes.mmd)
- [Implementation decisions, checks and AI contribution](docs/M2.md)
- [Photo sources](docs/PHOTOS.md)
- [Domain tests](tests/menu.test.ts) · [Service, repository and reload tests](tests/kitchen.test.ts)

[Production offline check and repeat instructions](docs/OFFLINE.md)
