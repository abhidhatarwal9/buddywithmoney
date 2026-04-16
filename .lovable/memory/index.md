# Project Memory

## Core
- App: Buddy with Money (BWM) - mobile-first personal finance app.
- Stack: Supabase, React Query, Recharts, framer-motion, xlsx, Gemini for AI.
- Design: 'Bubble OS' aesthetic, backdrop-blur, DM Sans & Playfair Display fonts.
- Formatting: 3-decimal precision for ALL financial values.
- Constraint: Month/year selection is ONLY editable on the Dashboard, applied globally.
- Nav: 5 buttons only (Budget/Save/Txns/In/Out), no Dashboard icon. Swipe navigation between pages.
- Editing: All edits use popup dialogs (EditDialog component), never inline.
- Capacitor configured for native app (appId: app.lovable.buddywithmoney).

## Memories
- [Budget Logic](mem://features/budget-logic) — Formulas for balances, budgets, spending, and savings rate
- [UI Style](mem://design/ui-style) — Bubble OS aesthetic, 3-decimal precision, fonts, and toggles
- [App Structure](mem://project/structure) — App sequence, Header menu, and Profile page details
- [Transactions](mem://features/transactions) — Transaction fields, currency overrides, and UI placement
- [Dashboard Analytics](mem://features/dashboard-analytics) — Stat card ordering, Pie chart rules, and AI Buddy
- [Time Filtering](mem://features/time-filtering) — Month/year selection is global and only editable on Dashboard
- [Data Export](mem://features/data-export) — Exporting data to Excel and PDF formats
- [AI Receipt Scanner](mem://features/ai-receipt-scanner) — Extraction fields, duplicate checks, and editing capabilities
- [Savings Module](mem://features/savings-module) — Investment tracking logic based on Invested Value
- [Currency Support](mem://features/currency-support) — 10 global currencies, overrides, and real-time conversion
- [Founder Page](mem://features/founder-page) — Specific text to display on the founder page
- [Badges System](mem://features/badges) — Badge definitions, popup dialog in menu, earned based on financial context
- [Edit Popups](mem://design/edit-popups) — All editing uses EditDialog component with current/new value display
- [Auto-link Transactions](mem://features/auto-link-txn) — Transaction payment method matching outgoing auto-adds amount
