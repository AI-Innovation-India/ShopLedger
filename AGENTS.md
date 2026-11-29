# ShopLedger

## Stack

- Node.js with CommonJS modules, Express 4, and body-parser for JSON requests.
- Express serves the plain HTML, CSS, and JavaScript UI from `public/` and mounts the routers under `/api`.
- Persistence is a local JSON file at `data/db.json`, read and written synchronously by `lib/store.js`.

## Module map

- `routes/customers.js` — Lists Khata customers and recent settlements, and records settlements.
- `routes/orders.js` — Lists and fetches orders, places orders, and handles cancellation.
- `routes/products.js` — Lists and filters products and lists active coupons.
- `routes/reports.js` — Serves dashboard and GST reconciliation reports, cart pricing previews, and admin export.
- `lib/coupons.js` — Normalizes and validates coupon codes and calculates discounts.
- `lib/dates.js` — Formats local dates, normalizes date strings, and computes fiscal-year labels.
- `lib/inventory.js` — Looks up products, checks and adjusts stock, and summarizes inventory.
- `lib/invoice.js` — Recalculates invoice figures and renders printable HTML.
- `lib/ledger.js` — Finds and lists customers, manages Khata debits, and records settlements.
- `lib/orders.js` — Adds, fetches, cancels, filters, and sorts orders.
- `lib/pricing.js` — Calculates checkout subtotals, discounts, line GST, and totals.
- `lib/reports.js` — Summarizes dashboard metrics and compares invoice figures with stored order totals.
- `lib/store.js` — Reads and writes JSON, supplies missing collections and counters, and appends audit entries.
- `lib/tax.js` — Resolves GST rates and splits GST into CGST and SGST.

## Commands

- Start the app with `node server.js` or `npm start`.
- Run tests with `node --test`. The `npm test` script is a placeholder that exits with an error.

## Rules

1. Write characterization tests before changing behavior.
2. Change only the modules the ticket is about.
3. Tests use in-memory data and never read or write `data/db.json`.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket

- Order history sorting and date-range filters compare day-first strings, which can give incorrect results across months or years.
- The Khata settlement route passes the raw amount to the ledger. A string amount can concatenate with `totalSettled` and corrupt the customer balance.
- Allowed files: `lib/orders.js` (`list()` only), `lib/dates.js`, `lib/ledger.js`, and `routes/customers.js`.
