# Roadmap

## In progress (this turn)
1. [x] AI bulk transactions — buddy-ai generates `[ADD_TRANSACTIONS:{...}]`, BuddyAI.tsx confirms & inserts (undo-able)
2. [x] Current Value toggle — per-category dropdown (CurrentValueDropdown) on Savings, Portfolio and via cards; projections applied to Savings, Investments, Portfolio, Dashboard, This Month Saved, Emergency Fund. Withdrawals never grow. Original/Current rows shown in Portfolio hero + Past Months table and Dashboard Savings & Investments card. Tests: src/test/currentValue.test.tsx (6 passing).
3. [x] Undo/Redo system (50 moves) — actionHistory.ts wired into all mutations (transactions, salary_budget, incoming, outgoing, savings, ledger_entries); ActionHistorySync in App.tsx scopes history per user; route /menu/undo + "Undo Actions" row in Menu. Verified end-to-end in preview: add → undo removes row → redo restores it (checked in DB).
4. [x] Calculator buttons smoother & easier to touch — FloatingCalculator rewritten: 72-76px keys, onPointerDown instant press + haptics, keyboard press feedback, aria-labels on every key, desktop keyboard hint badges + footer hint
5. [x] "Other" savings entry with a custom name becomes its own category everywhere (customName input + addCustomSavingsType in handleSave; test: src/test/customSavingsTypes.test.ts)

## Notes
- Undo history is client-side (localStorage per user), capped at 50 actions. Transaction undo covers the transaction row itself, not the linked incoming/outgoing/ledger side effects.
- Current Value: withdrawals (negative amounts) are never grown; gating happens inside project().
