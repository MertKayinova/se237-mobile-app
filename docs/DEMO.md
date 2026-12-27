# Walkthrough • S3 Food Ordering

[Watch the 3 minute 40 second demo](https://drive.google.com/file/d/1khAyXXNWwKjfcCiPrm8QlRWtMAVcalTd/view?usp=drive_link). The silent video uses application screenshots, English captions and selected output from the test run. Each step below can also be reproduced in a fresh browser profile. Keep your existing data by using a different port.

| Time | Action | Check |
| --- | --- | --- |
| 00:00 | Menu → Iced latte → Large | Only 300 ml of the required 360 ml is present. |
| 00:20 | Stock → Low stock → Milk → Use 301 | The error leaves 300 ml and an empty ledger. |
| 00:40 | Restock 60, reload, reopen Large | The ledger shows 360 ml. The large size is available. |
| 01:00 | Add a large latte, increase to two and place | 720 ml cannot be reserved. No order exists. |
| 01:20 | Reduce to one, place, cancel | Milk is returned once. Cancelled orders stay in history. |
| 01:40 | Place a regular latte and a burger as separate tickets | Two tickets are waiting. |
| 01:50 | Prep → try one ticket, then both | The first request fails. The second starts both. |
| 02:10 | Reload, open Orders, mark burger ready and complete it | Inspect the four status entries. The latte is still preparing. |
| 02:40 | Overview → Stock → Milk, then reload and reopen Overview | One completed sale of ₺295, one active ticket, 12 movements and 180 ml milk. |
| 03:10 | Run `npm test -- --reporter=verbose` | Review invalid sizes, combo pricing and discounts. |
| 03:20 | Inspect the stock and persistence results | Check rejected movements and repeat launches. |
| 03:30 | Inspect the order and batch results | Verify the deadline, rollback and the final count of 48 passed tests. |

For an additional boundary check, place a ticket and leave it beyond the 15-minute window. Open Orders and release the expired hold. The fake-clock tests reproduce this boundary without waiting.
