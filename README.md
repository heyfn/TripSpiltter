# Trip Splitter

A two-page app for splitting shared trip expenses. React, Redux Toolkit, React Router, strict TypeScript, CSS Modules. Data stays in the browser.

## 1. Run it

```bash
npm install
npm run dev
```

Other scripts: `npm run typecheck`, `npm run lint`, `npm run build`, `npm run test`.

**Not finished:**
- There are currently **no automated tests**. Vitest and React Testing Library are set up (`npm run test`), but the test files were removed, so the script reports "no test files". The split and balance logic is pure TypeScript in `src/domain`, so it is easy to test without React.
- The five members are fixed (no add or rename), and an existing expense cannot be edited.
- Layout was checked in Chrome at 360px only, not on real devices.

Small extras beyond the brief: a "who pays whom" settlement list under the balances, a wheel-style date picker next to the date input, and click sounds.

## The extra-paisa rule

Splitting never loses or invents a paisa. Each share is rounded down, then the leftover paise go one each to participants in **member-list order**, not click order. So ₹100 between 3 is ₹33.34 + ₹33.33 + ₹33.33. For percentage splits, members at 0% never get a leftover paisa. One function (`computeShares`) is used everywhere, so balances always sum to exactly ₹0.

## 2. Three decisions

1. **Integer paise, never floats.** Amounts are integers in paise. Percentages become integer basis points (33.33 → 3333) by parsing the typed string, never `parseFloat(x) * 100`. This avoids 0.1 + 0.2 style errors and keeps balances summing to exactly zero.

2. **State placement.** Redux holds only members and expenses, the data both pages share. Balances, the sorted list and totals are derived with `useMemo`, so they can't drift and deleting updates them instantly. The form draft (all strings) and its errors stay in the form component, so Cancel discards them for free. Errors are checked on Save and cleared as the user edits each field.

3. **localStorage via a store subscription.** Storage is read once at startup and written by a subscription in `store/persistence.ts`, so reducers stay pure and components never touch storage. Saved data goes through a hand-written parser that takes `unknown` and checks every field without casts. If it is missing or unreadable, the app starts from the sample data. A saved list with zero expenses is valid and kept.

Money parsing, splitting, balances and validation live in plain TypeScript under `src/domain`, with no React imports. Components only render and handle events.

## 3. With another day

- Write the tests: split and balance logic (including ₹100 between 3), plus the form showing errors and saving valid input.
- Add and edit members; edit expenses.
- Test more browsers, real devices and a screen reader.
- Show the remaining amount live while typing shares.

## 4. AI use

I used Claude Code in VS Code to scaffold the project, write and review code phase by phase, and explain concepts. I checked each phase by running typecheck, lint and the build, scanning for banned patterns and trying the app in the browser, and I checked the balances against hand-computed numbers.

## ~ Farhat Naaz
