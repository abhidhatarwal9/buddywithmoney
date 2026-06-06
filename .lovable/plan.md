# Plan — 8 requested improvements

A large batch — grouping by area. Backend changes are flagged; the rest is frontend-only.

## 1. Strip explanatory copy (frontend)
Remove all helper/explanation lines across the app:
- Tax calculator: drop "taxable income %", regime explainers, slab descriptions.
- Splits: remove "kept separate from your dashboard".
- Audit Splits, Calculators, Portfolio, LedgerEntryPage, TransactionForm for similar muted "helper text" lines and delete them.

## 2. Friends page (backend + frontend)
New menu item **Friends** (after Profile). New tables:

```text
friendships(id, requester_id, addressee_id, status[pending|accepted|blocked], created_at, updated_at)
shared_badges(id, from_user_id, to_user_id, badge_code, created_at)
```

`profiles.username` already exists → use it as the searchable handle (case-insensitive).

Frontend `src/pages/Friends.tsx`:
- Search input → query profiles by username/display_name (excluding self & existing friends).
- "Add" sends a friend request (status=pending).
- Tabs: **Friends**, **Requests** (incoming accept/decline), **Sent**.
- Each friend row → open friend detail sheet with: shared badges, "Share a badge" picker, quick action "Add to Split".

## 3. Trips inside Splits (frontend, localStorage)
On `/splits` add **+ New Trip** button → modal:
- Trip name, list of participants (free-text + pick from Friends).
- Inside trip page (`/splits/trip/:id`):
  - Add expense (payer, amount, split-mode: equal / custom shares, note, date).
  - Auto-compute who owes whom (greedy settlement).
  - Ledger-style entry list.
  - **Export PDF** button (jsPDF + autotable) — header, participants, expenses table, net settlements.

## 4. Add-amount popup for ledger entries
Replace the current `prompt()` in `LedgerEntryPage` "Add Amount" / "Withdraw" with a small Dialog: single numeric field, +/- sign auto-handled, Save / Cancel. Clean minimal styling.

## 5. Transaction form: stacked, big controls, single page
Refactor `TransactionForm.tsx`: remove 2-col grid, stack vertically, taller controls (h-11), bigger icons. Compress spacing (`space-y-2`) so it still fits one viewport on mobile. Save button stays in header.

## 6 + 8. Tax calculator overhaul
In `Calculators.tsx` Tax tab:
- Multi-income ledger: add rows (label + amount), running total like incoming ledger.
- Inputs: deductions (80C, 80D, HRA, home-loan interest, NPS, other), regime toggle, age band (for old regime senior/super-senior slabs).
- Output breakdown card: Gross → Standard Deduction → Chapter VI-A → Taxable → Slab-wise tax rows → Rebate 87A → Surcharge → Cess 4% → **Total tax**.
- No explanatory paragraphs, only labels + numbers.

## 7. Split settlement
On Splits page (per-friend group) add **Settle Up** button → marks all entries between user and that friend as settled (or zeroes net by inserting balancing entry). Settled entries collapse under a "Settled" accordion. Trip page also gets per-pair settle button after computing net.

## Technical notes
- DB migration: `friendships`, `shared_badges` with proper GRANT + RLS (visible to either participant).
- New deps: `jspdf`, `jspdf-autotable` (lightweight, already common). Check if installed; install only if missing.
- Routes added: `/friends`, `/splits/trip/:id`.
- All new copy stays label-only; no helper sentences.

## Out of scope (will not do this turn unless asked)
- Realtime presence / chat between friends.
- Server-side trip storage (kept client-side until you ask).
