# Roadmap

## In progress (this turn)
1. [x] AI bulk transactions — buddy-ai generates `[ADD_TRANSACTIONS:{...}]`, BuddyAI.tsx confirms & inserts (undo-able)
2. [x] Current Value toggle — mounted in App.tsx; toggle + rate input on /savings; projections applied to Savings (Portfolio card, This Month Saved, Emergency Fund, All-Time Savings), Investments, Portfolio, Dashboard (Investments + Emergency Fund + Total Invested). Withdrawals stay un-grown. Tests: src/test/currentValue.test.tsx (4 passing).
3. [ ] Undo/Redo system (50 moves) + Undo Actions page in Menu (NOT wired yet — src/lib/actionHistory.ts + src/pages/UndoHistory.tsx exist but no providers/routes/menu row/mutation hooks use recordAction)
4. [x] Calculator buttons smoother & easier to touch — FloatingCalculator rewritten: 72-76px keys, onPointerDown instant press + haptics, keyboard press feedback, aria-labels on every key, desktop keyboard hint badges + footer hint

## Notes
- Undo history is client-side (localStorage per user), capped at 50 actions. Not wired anywhere yet.
- Current Value: withdrawals (negative amounts) are never grown; gating happens at call sites via `enabled &&` (project() itself is pure math).

