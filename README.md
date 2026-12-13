# VetStore Pro

Open-source inventory and point-of-sale software for veterinary stores in Pakistan. Phase 1 runs in a browser with React, TypeScript, Vite, Tailwind CSS and IndexedDB.

## Run locally

Use Node.js 22.12+ (tested on Node 24) and npm.

```sh
git clone https://github.com/Turgut6/VetStore-Pro.git
cd VetStore-Pro
npm ci
npm run dev
```

Open the URL Vite prints. For an offline-capable production preview, stop the dev server and run:

```sh
npm test
npm run build
npm run preview
```

The build type-checks the project and writes a static PWA to `dist/`. Serve its contents at the root of an HTTPS origin. Localhost also works for testing. Load it online first and allow the service worker to finish caching. In a supported Android browser, use **Install app** or **Add to Home screen**. The development server does not enable the service worker.

For a browser smoke test, leave the production preview running at port 4173. In a second terminal run `node smoke.mjs`. Set the CHROMIUM environment variable if Chromium is outside /usr/bin/chromium. This uses an isolated browser profile, checks a purchase and sale, generates a PDF in memory and reloads offline at mobile width.

## First sale

1. The default dashboard shows a persistent **Demo store** with fictional data. Try a sale there, or use **Switch to live store** in the sidebar to start empty. Bookmark the URL ending in `#live` to return directly. On mobile, open the menu at the top left.
2. Add a product in **Inventory** with a PKR sale price and low-stock threshold. Add a supplier in **Suppliers**.
3. In **Purchases**, record one batch per receipt. Reusing a batch for the same product requires matching cost and expiry. Check purchase totals and stock by batch.
4. Optionally add a customer. **Point of sale** lists available batches by earliest expiry. Add whole units, select a customer or Walk-in, then complete the sale. Print the invoice or use the device's PDF option.
5. **Reports** shows all sales, reprintable invoices, batch status and available stock at cost. The dashboard tracks daily revenue, invoices, product counts, low stock, expiry within 30 days and 7/30-day revenue. Contact lists show transaction counts and totals. Edit contact phones, sale prices and thresholds without changing previous bills.

Amounts use integer paisa. Dates use Pakistan time (UTC+5). A batch remains eligible through its expiry date. Completing a sale saves the invoice and inventory together. An outdated tab must reload before writing.

## Phase 1 limits

- Each browser profile and origin has separate local data. Switching ports or devices changes the database. Clearing site data or browser eviction can permanently erase records. There is no backup, synchronization, sign-in or application-level encryption. Use a trusted device and keep independent records.
- Designed for small stores. Each store is saved as a single snapshot. Unsaved carts are lost on reload or switching stores. Names serve as fixed identifiers. Posted entries cannot be edited, voided or returned.
- No tax integration, payment processing, credit ledger, discounts, stock corrections or statutory accounting. Reports cover recorded transactions only. Confirm local invoicing requirements before business use.
- Tested in desktop Chromium including a narrow viewport. Physical Android devices and receipt printers still need field testing.

See [CONTRIBUTING.md](CONTRIBUTING.md) and [ROADMAP.md](ROADMAP.md). Released under the [MIT License](LICENSE).
