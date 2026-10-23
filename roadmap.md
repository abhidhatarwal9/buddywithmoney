# Roadmap

## In progress (this turn)
1. [x] AI bulk transactions — buddy-ai generates `[ADD_TRANSACTIONS:{...}]`, BuddyAI.tsx confirms & inserts (undo-able)
2. [ ] Current Value toggle + return-rate input applied to all savings displays (NOT wired yet — provider exists at src/contexts/CurrentValueContext.tsx but is not mounted in App.tsx)
3. [ ] Undo/Redo system (50 moves) + Undo Actions page in Menu (NOT wired yet — src/lib/actionHistory.ts + src/pages/UndoHistory.tsx exist but no providers/routes/menu row/mutation hooks use recordAction)
4. [x] Calculator buttons smoother & easier to touch — FloatingCalculator rewritten: 72-76px keys, onPointerDown instant press + haptics, keyboard press feedback, aria-labels on every key, desktop keyboard hint badges + footer hint

## Notes
- Undo history is client-side (localStorage per user), capped at 50 actions. Not wired anywhere yet.
- Current Value provider exists; needs mounting + Savings/Investments/Portfolio/Dashboard/Emergency integration.
