# Big Refactor Plan

This is a large multi-area request. I'll group it into tracks so you can see exactly what changes.

## 1. Auth & Profile

- **Apple sign-in fix**: re-run social auth configuration to enable both Google and Apple via Lovable Cloud managed OAuth. Keep existing buttons; ensure provider is enabled server-side.
- **Forgot password on Sign In page**: add "Forgot password?" link → opens `/auth/forgot` page (no popup). Sends OTP via `supabase.auth.resetPasswordForEmail` with redirect to `/auth/reset`.
- **Reset password in Profile**: new "Reset Password" button → navigates to `/profile/reset-password` page where user enters OTP from email + new password. Uses `verifyOtp({type:'recovery'})` then `updateUser({password})`.
- **Delete account (Profile, last section)**: red "Delete Account" button → confirmation page. Calls a new edge function `delete-account` (service-role) that deletes rows in all user tables + `auth.admin.deleteUser`. Frees the email for re-signup.
- **Date of Birth field**: replace native date input with shadcn Popover + Calendar so width matches other fields on 402px viewport.

## 2. Replace ALL popups with full pages (back + close on top)

New shared layout `<DetailPageShell title back close>`. Routes added:

- `/transactions/add` and `/transactions/:id` (replace TransactionDetailDialog + add dialog)
- `/budget/add`, `/budget/:id` (replace budget dialogs)
- `/savings/add`, `/savings/:id`
- `/ledger/:side/:id/entry/add`, `/ledger/:side/:id/entry/:entryId`
- `/menu` (full page for the hamburger menu options)

Every existing `<Dialog>` for add/edit/detail in Transactions, Budget, Savings, Incoming, Outgoing, Ledger, Menu is replaced by `navigate(...)`.

## 3. Add Transaction page (new)

Fields stacked, mobile-safe (`max-w-md`, `px-4`, no overflow):
- Category (from current month budget categories)
- Date (Popover + Calendar — proportional)
- Big amount input with currency selector
- Payment method
- **Deduct From**: dropdown listing all Incoming ledger items (Bank Accounts, Vouchers, Lended, + custom incoming ledgers) — required, no "(optional)" label
- **To Be Paid**: dropdown listing all Outgoing ledger items (Credit Card Bills, Borrowed, + custom outgoing ledgers) — required, no "(optional)" label

## 4. Filter & date pickers sizing

Audit all date range filters (Transactions, Dashboard, exports), Profile DOB, Add Transaction date, etc. Wrap all date pickers in `flex-1 min-w-0` with consistent height `h-10` so they don't overflow or dwarf siblings.

## 5. Savings page redesign

- Top: 2 cards — "This Month Saved", "All Time Saved" (both clickable).
- Click "This Month Saved" → `/savings/this-month` page with table of this month's saving transactions.
- Click "All Time Saved" → `/savings/history` page with month-by-month table + grand total synced with All-Time card.
- Keep Emergency Fund card as-is (Add/Withdraw).
- Add "Previous Months Savings Transactions" card.

## 6. Custom ledger deletion

Add delete button on user-created ledgers (NOT on the 5 protected defaults). Confirmation page (not popup). Cascade deletes its entries.

## 7. Detailed ledgers in exports

Update `exportToExcel.ts`:
- Excel: add one sheet per custom ledger with all entries.
- PDF/HTML: add a "Ledgers" section listing each ledger with its entries table.

## 8. Daily-rotating gradients (all pages)

Extend the existing daily palette in `main.tsx` to also drive page-header gradients (not just dark body bg). Add `--page-grad` CSS var and use across hero headers in Dashboard, Incoming, Outgoing, Savings, Profile, Transactions.

## 9. Dashboard

- Increase main "Dashboard"/welcome heading size (e.g. `text-3xl`→`text-4xl`) and apply the daily gradient text style.

## 10. Bottom nav (Bubble OS feel)

Smooth spring transitions, scale + glow on active, blurred translucent bar, larger Transactions icon (center), haptics on tap if available. Implemented with framer-motion.

## 11. Budget Calendar

New "Calendar" view on Budget page:
- Month grid; each day shows colored dots — one color per budget category that had spending that day (from `transactions` table).
- Filter chips above calendar to toggle which categories to show.

## 12. Badges hardening

- DB: add unique constraint `(user_id, code)` if missing; cleanup query to delete duplicates keeping earliest.
- Raise thresholds in `useBadges` award logic (e.g. Great Saver ≥ 30%, Super Saver ≥ 45%, Frugal < 50% spend, etc.).
- Remove "AI awards badge per conversation"; BuddyAI no longer calls `award`. Only system rules award, and only on meaningful milestones (e.g. 3 consecutive months in budget, ≥ 6 months savings history, etc.).

---

## Technical notes

- **New routes** registered in `src/App.tsx`.
- **New edge function**: `supabase/functions/delete-account/index.ts` using `SUPABASE_SERVICE_ROLE_KEY` to wipe user data + `auth.admin.deleteUser`.
- **Migration**: unique index `badges_user_code_uniq`; cleanup duplicates.
- **Shared component**: `src/components/DetailPageShell.tsx` (back arrow + close + title + daily gradient header).
- **Date picker component**: `src/components/DatePickerField.tsx` to standardize sizing everywhere.
- **No DB schema changes** beyond badges unique index.

---

## Scope / order of execution

I'll ship in this order so each track is independently usable:
1. Auth (Apple fix, forgot password, profile reset, delete account, DOB picker)
2. Page-replaces-popup framework + Add/Detail Transaction pages
3. Filter/date sizing pass
4. Savings redesign + history pages
5. Custom ledger delete + detailed exports
6. Daily gradients + Dashboard heading + Bubble OS nav
7. Budget calendar
8. Badges cleanup

This is a multi-message effort — approve and I'll start with track 1.