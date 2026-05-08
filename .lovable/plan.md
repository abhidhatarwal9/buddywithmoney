## Overview

Major restructure of Savings, Incoming, Outgoing, Dashboard, Profile pages plus a new full-page detail flow replacing dialog popups, and a back-to-app control on PDF/Excel exports.

---

## 1. Savings page (full rewrite)

Remove existing layout. New top-down structure:

1. **Two summary cards (side-by-side)**
   - "This Month Saved" — sum of savings rows for selected month/year
   - "All Time Saved" — sum across all months (linked to history table total below)

2. **Emergency Fund card (large)**
   - Shows current balance (a dedicated `savings` row of type `Emergency`)
   - Two action buttons: **Add to Fund** / **Withdraw from Fund** (open small inline form, not dialog)

3. **This-month Savings Transactions card**
   - Lists savings entries for selected month
   - Inline "Add" form at top of card + a small floating "+" button at top-right of card
   - Tap row → navigates to new full-page detail (see §6)

4. **Monthly Savings History table**
   - Columns: Month | Total Invested
   - Rows: every month with savings activity, newest first
   - Footer row: Grand Total — wired to the "All Time Saved" card up top

---

## 2. Incoming page (full rewrite)

Remove all default category seeding code and all custom-ledger seeding. New layout:

- Two top buttons:
  - **+ Add Source** (single-input category, e.g. "Salary")
  - **+ Create Custom Ledger** (multi-entry ledger with its own page)

- **3 permanent default ledgers** always shown for every user (auto-seeded on first visit, cannot be deleted):
  - Bank Accounts
  - Vouchers
  - Lended

- **Single-input sources list**: each row is name + amount, no inline edit/delete buttons. Tap → opens full-page detail (§6).
- **Custom ledgers list** (defaults + user-created): tap → navigates to a **full new page** (`/incoming/ledger/:id`) with a back arrow at top-left returning to `/incoming`. The page shows all entries with full add/edit/delete control and a total.
- **Total Incoming card** at bottom: sum of all single sources + all ledger entry totals (every ledger independent, no merging).

---

## 3. Outgoing page (full rewrite)

Mirror of Incoming:

- No default single categories.
- 2 permanent default ledgers (cannot delete): **Credit Card Bills**, **Borrowed**.
- Two buttons: **+ Add Category** and **+ Create Custom Ledger**.
- Tap a single category → full-page detail. Tap a ledger → `/outgoing/ledger/:id` full page with back arrow.
- **Total Outgoing** card at bottom.

---

## 4. Dashboard

- Wire "Incoming Balance" stat → exact same total as Incoming page total.
- Wire "Outgoing Balance" stat → exact same total as Outgoing page total.
- Planned-vs-Spent bar chart: on hover/long-press of a category, **only highlight that category's two bars** (others fade to ~25% opacity). Do NOT darken the whole chart background.

---

## 5. Profile

- Fix overlapping cards (Age / Earning / Debt). Switch to single-column or 2-col grid with `gap-4 min-w-0` and `truncate` on long values. Apply the same min-width/gap fix to other dialogs/cards where overlap was reported.

---

## 6. Replace popups with full-page entry/category detail

New route: `/entry/:type/:id` (`type` ∈ `incoming-source`, `incoming-ledger-entry`, `outgoing-category`, `outgoing-ledger-entry`, `transaction`, `savings`).

Page contents:
- Top bar: **← Close / Back** button (returns to previous route).
- Header: which category/entry, amount, date, notes, etc.
- Two big buttons: **Edit** and **Delete**.

Replace `TransactionDetailDialog`, `EntryDetailDialog`, and the click-to-open dialog flow on Incoming/Outgoing/Savings/Transactions with `navigate(...)` to this page.

---

## 7. Pop-out top-margin

Already partly fixed for dialogs. Ensure new full-page routes also use the global `pt-safe` / `pt-12` AppLayout offset so content doesn't slide under the phone notch.

---

## 8. Export back-to-app

- Excel: after `XLSX.writeFile`, show a toast "Exported. Tap to return" — no UI change needed (download stays in browser).
- PDF: the printable HTML opens in a new tab. Add a fixed top-bar in the generated HTML with a **"← Back to App"** button that calls `window.close()` (and a fallback link back to the app URL).

---

## Technical notes

- New route file: `src/pages/EntryDetail.tsx`. Register in `App.tsx`.
- New route files: `src/pages/IncomingLedger.tsx`, `src/pages/OutgoingLedger.tsx` (full-page versions of `CustomLedgerDialog`).
- Default-ledger seeding moves into `useCustomLedgers` hook so it runs once per user, not per page mount.
- `Savings` page emergency-fund logic: reserve `type='Emergency'` row, treat specially in totals.
- Dashboard chart hover: use Recharts `activeIndex` + per-cell opacity, drop the dark overlay.
- Keep all financial values at 3-decimal precision (existing rule).
- No DB schema changes required — existing tables cover everything.
