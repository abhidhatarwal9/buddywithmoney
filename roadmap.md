# Roadmap

## In progress (this turn)
1. [x] AI bulk transactions — buddy-ai generates `[ADD_TRANSACTIONS:{...}]`, BuddyAI.tsx confirms & inserts (undo-able)
2. [ ] Current Value toggle + return-rate input applied to all savings displays
3. [ ] Undo/Redo system (50 moves) + Undo Actions page in Menu
4. [ ] Calculator buttons smoother & easier to touch

## Notes
- Undo history is client-side (localStorage per user), capped at 50 actions.
- Wired so far: budget (salary_budget/incoming/outgoing), transactions, savings, ledger entries (borrowed/lended + custom), Savings/Emergency cards. Not wired: unsettled inbox, share-receive, big spendings, friends/trips.
