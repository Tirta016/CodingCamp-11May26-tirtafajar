# Implementation Plan: Expense and Budget Visualizer

## Overview

Implement a single-page, client-side expense tracker using plain HTML, CSS, and Vanilla JavaScript. The app follows a unidirectional data flow: Event Handler → Validator → State Update → Storage → Renderer. All logic lives in `js/app.js`, styles in `css/styles.css`, and the entry point is `index.html`. Chart.js is loaded from CDN. Property-based tests use fast-check.

---

## Tasks

- [x] 1. Create project file structure and HTML skeleton
  - Create `index.html` with the full HTML structure: `<header>` containing `#balance-display`, `<main>` with `#form-section`, `#chart-section`, and `#list-section`
  - Include all form fields: `#item-name` (text, maxlength=100), `#amount` (number, step=0.01), `#category` (select with Food/Transport/Fun options and a default placeholder), and a submit button
  - Add inline error `<span>` elements (`#error-item-name`, `#error-amount`, `#error-category`) with `aria-live="polite"`
  - Add `#storage-error` div (hidden by default), `#chart-empty-msg`, `#spending-chart` canvas with `aria-label` and `role="img"`, `#transaction-list` with `role="list"`, and `#empty-list-msg`
  - Add `<script>` tag for Chart.js CDN and `<link>` for `css/styles.css` and `<script>` for `js/app.js`
  - Create empty `css/styles.css` and empty `js/app.js` placeholder files
  - _Requirements: 1.1, 2.5, 4.1, 5.5, 7.2, 7.5_

- [x] 2. Implement CSS styling
  - [x] 2.1 Write base reset, layout, and header styles
    - Add CSS reset (box-sizing, margin/padding), flexbox column layout for `<main>` with gap ≥ 16px between sections
    - Style `<header>` and `#balance-display` (positioned above the list), section headings with font size at least 4px larger than body text
    - _Requirements: 4.1, 7.1, 7.3_

  - [x] 2.2 Write form, transaction list, chart, responsive, and focus styles
    - Style `#form-section` inputs, select, button, and `.error-msg` (inline error display)
    - Style `#transaction-list` as a scrollable container (`overflow-y: auto`, `max-height`) with individual entry layout including the delete control
    - Style `#chart-section` canvas sizing and `#chart-empty-msg` empty-state message
    - Add `@media` breakpoints for 320px, 768px, 1024px, and 1920px to prevent horizontal scrolling
    - Add `:focus-visible` outlines for all interactive elements (inputs, select, buttons)
    - _Requirements: 2.2, 7.1, 7.3, 7.6_

- [x] 3. Implement core JavaScript — Constants, State, Storage, and Validator
  - [x] 3.1 Implement Constants and State sections in `js/app.js`
    - Define `STORAGE_KEY = "expense_transactions"`, `CATEGORIES = ["Food", "Transport", "Fun"]`, and validation limits (`NAME_MAX = 100`, `AMOUNT_MIN = 0.01`, `AMOUNT_MAX = 999999999.99`)
    - Define the in-memory `transactions` array (module-level, starts empty)
    - _Requirements: 1.1, 6.1_

  - [x] 3.2 Implement `loadFromStorage()` and `saveToStorage(transactions)`
    - `loadFromStorage()`: reads `STORAGE_KEY` from `localStorage`, parses JSON, returns the array if valid, returns `null` on parse error or if result is not an array
    - `saveToStorage(transactions)`: serializes to JSON and writes to `localStorage`, returns `true` on success, catches exceptions and returns `false`
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

  - [ ] 3.3 Write property test for Property 1 — Transaction serialization round-trip
    - **Validates: Requirements 6.1, 6.2, 6.3**
    - Generate random arrays of valid Transaction objects using fast-check
    - Serialize each array via `saveToStorage` (or direct `JSON.stringify`) then deserialize via `loadFromStorage` (or direct `JSON.parse`)
    - Assert deep equality of all fields (`id`, `name`, `amount`, `category`, `timestamp`) for every entry
    - Tag: `Feature: expense-budget-visualizer, Property 1: Transaction serialization round-trip`
    - _Requirements: 6.1, 6.2, 6.3_

  - [x] 3.4 Implement `validateForm(name, amount, category)`
    - Returns `{ valid: boolean, errors: { name?, amount?, category? } }`
    - `name`: reject if empty after trim or longer than 100 characters
    - `amount`: reject if non-numeric, < 0.01, or > 999,999,999.99
    - `category`: reject if not one of `"Food"`, `"Transport"`, `"Fun"`
    - _Requirements: 1.4, 1.5_

  - [ ] 3.5 Write property test for Property 4 — Whitespace-only or empty name is rejected
    - **Validates: Requirements 1.4**
    - Generate strings composed entirely of whitespace characters (spaces, tabs, newlines) or the empty string
    - Assert `validateForm(ws, 1, "Food").valid === false` with an error on the `name` field
    - Assert the transaction array remains unchanged after the rejection
    - Tag: `Feature: expense-budget-visualizer, Property 4: Whitespace-only or empty name is rejected`
    - _Requirements: 1.4_

  - [ ] 3.6 Write property test for Property 5 — Out-of-range amount is rejected
    - **Validates: Requirements 1.5**
    - Generate numeric values that are less than 0.01 or greater than 999,999,999.99
    - Assert `validateForm("x", amt, "Food").valid === false` with an error on the `amount` field
    - Assert the transaction array remains unchanged after the rejection
    - Tag: `Feature: expense-budget-visualizer, Property 5: Out-of-range amount is rejected`
    - _Requirements: 1.5_

- [ ] 4. Checkpoint — Ensure storage and validation tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 5. Implement State Updaters and Balance/List Renderers
  - [ ] 5.1 Implement `addTransaction(name, amount, category)` and `deleteTransaction(id)`
    - `addTransaction`: creates a new Transaction object (`id` via `crypto.randomUUID()` or fallback, `timestamp` via `Date.now()`), produces a new array (immutable update), calls `saveToStorage`; if save returns `false`, shows `#storage-error` and does NOT update state or DOM; on success updates state and calls all renderers
    - `deleteTransaction(id)`: filters the transaction out of state to produce a new array, calls `saveToStorage`; if save returns `false`, shows `#storage-error` and does NOT update state or DOM; on success updates state and calls all renderers
    - _Requirements: 1.2, 1.6, 3.2, 3.5, 6.1, 6.2_

  - [ ] 5.2 Write property test for Property 3 — Adding a valid transaction grows the list by one
    - **Validates: Requirements 1.2, 2.3**
    - Generate valid (name, amount, category) inputs using fast-check
    - Call `addTransaction` and assert the in-memory transaction array has exactly one more entry than before
    - Assert the new entry is retrievable by its id
    - Tag: `Feature: expense-budget-visualizer, Property 3: Adding a valid transaction grows the list by one`
    - _Requirements: 1.2, 2.3_

  - [ ] 5.3 Write property test for Property 6 — Deleting a transaction shrinks the list by one
    - **Validates: Requirements 3.2**
    - Generate non-empty arrays of Transaction objects using fast-check
    - Pick a random id from the array, call `deleteTransaction(id)`, assert the array has exactly one fewer entry
    - Assert no entry in the resulting array has the deleted id
    - Tag: `Feature: expense-budget-visualizer, Property 6: Deleting a transaction shrinks the list by one and removes the entry`
    - _Requirements: 3.2_

  - [ ] 5.4 Implement `renderBalance()`
    - Reads the in-memory `transactions` array, sums all `amount` fields, formats to exactly 2 decimal places, and sets `#balance-display` text content to `"Total: $X.XX"`; shows `"0.00"` when array is empty
    - _Requirements: 4.2, 4.3, 4.4, 4.5_

  - [ ] 5.5 Write property test for Property 2 — Balance equals sum of amounts
    - **Validates: Requirements 4.2, 4.3, 4.4, 4.5**
    - Generate random arrays of Transaction objects (including the empty array) using fast-check
    - Assert `computeBalance(txs)` equals the arithmetic sum of all `amount` fields formatted to exactly 2 decimal places
    - Assert the result is `"0.00"` when the array is empty
    - Tag: `Feature: expense-budget-visualizer, Property 2: Balance equals sum of amounts`
    - _Requirements: 4.2, 4.3, 4.4, 4.5_

  - [ ] 5.6 Implement `renderList()`
    - Clears `#transaction-list`, sorts transactions by `timestamp` descending, and renders one entry per transaction showing: item name, amount formatted to 2 decimal places, category, and a delete button with `aria-label="Delete {name}"`
    - Each entry has `role="listitem"` and a `data-id` attribute on the delete button
    - Shows `#empty-list-msg` when the array is empty; hides it otherwise
    - _Requirements: 2.1, 2.3, 2.4, 2.5, 3.1, 7.6_

  - [x] 5.7 Write property test for Property 9 — Each rendered transaction entry contains all required fields and a delete control
    - **Validates: Requirements 2.1, 3.1**
    - Generate non-empty arrays of Transaction objects using fast-check
    - Call `renderList()` and assert each rendered entry displays the item name, the amount formatted to exactly 2 decimal places, the category, and a focusable delete control
    - Assert the delete control's activation identifies the correct transaction id via `data-id`
    - Tag: `Feature: expense-budget-visualizer, Property 9: Each rendered transaction entry contains all required fields and a delete control`
    - _Requirements: 2.1, 3.1_

  - [ ] 5.8 Write property test for Property 10 — Transaction list is ordered by timestamp descending
    - **Validates: Requirements 2.4**
    - Generate arrays of Transaction objects with distinct timestamps using fast-check
    - Call `renderList()` and assert the rendered entries appear in descending timestamp order (most recently created first)
    - Tag: `Feature: expense-budget-visualizer, Property 10: Transaction list is ordered by timestamp descending`
    - _Requirements: 2.4_

- [ ] 6. Checkpoint — Ensure state updater and renderer tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 7. Implement `computeCategoryTotals` and `renderChart()`
  - [ ] 7.1 Implement `computeCategoryTotals(transactions)`
    - Returns `{ Food: number, Transport: number, Fun: number }` by summing `amount` for each category; returns all zeros for an empty array
    - _Requirements: 5.1, 5.2, 5.3_

  - [ ] 7.2 Write property test for Property 7 — Category totals are consistent with the transaction array
    - **Validates: Requirements 5.1, 5.2, 5.3**
    - Generate random arrays of Transaction objects using fast-check
    - Assert the sum of all per-category values returned by `computeCategoryTotals(transactions)` equals the sum of all `amount` fields in the array
    - Assert each category's total equals the sum of amounts of only those transactions belonging to that category
    - Tag: `Feature: expense-budget-visualizer, Property 7: Category totals are consistent with the transaction array`
    - _Requirements: 5.1, 5.2, 5.3_

  - [ ] 7.3 Implement `renderChart()`
    - Calls `computeCategoryTotals(transactions)` and filters to only categories with total > 0
    - If no categories have a non-zero total: destroys any existing Chart.js instance, hides `#spending-chart`, shows `#chart-empty-msg`
    - Otherwise: hides `#chart-empty-msg`, shows `#spending-chart`, creates or updates a Chart.js pie chart instance on `#spending-chart` with the filtered labels and data
    - Wraps Chart.js instantiation in `try/catch`; on `ReferenceError` (CDN load failure) shows `#chart-empty-msg`
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 7.5_

  - [ ] 7.4 Write property test for Property 8 — Chart data includes only non-zero categories
    - **Validates: Requirements 5.4**
    - Generate arrays of Transaction objects using a subset of categories (Food, Transport, Fun) via fast-check
    - Assert the labels and data arrays passed to Chart.js by `renderChart()` contain only categories whose computed total is strictly greater than zero
    - Assert categories with a zero total are absent from the chart data entirely
    - Tag: `Feature: expense-budget-visualizer, Property 8: Chart data includes only non-zero categories`
    - _Requirements: 5.4_

- [ ] 8. Implement Event Handlers and Init
  - [ ] 8.1 Implement form submit event handler
    - Attaches to `#transaction-form` `submit` event; calls `preventDefault()`; reads values from `#item-name`, `#amount`, `#category`; calls `validateForm`; if invalid, renders inline errors in the corresponding `#error-*` spans; if valid, clears error spans, calls `addTransaction`, and resets the form fields to their default state
    - _Requirements: 1.2, 1.3, 1.4, 1.5, 1.6_

  - [ ] 8.2 Implement delete button event handler (event delegation)
    - Attaches a single `click` listener to `#transaction-list` using event delegation; identifies delete button clicks via a CSS class or `data-id` attribute; calls `deleteTransaction(id)` with the transaction id from `data-id`
    - _Requirements: 3.2, 3.3, 3.4, 3.5_

  - [ ] 8.3 Implement `init()` and wire to `DOMContentLoaded`
    - `init()`: calls `loadFromStorage()`; if result is a valid array, sets in-memory `transactions` to it; if result is `null` (parse error or unavailable), sets `transactions` to `[]` and shows a persistent, non-modal warning banner that the user can dismiss; then calls `renderList()`, `renderBalance()`, and `renderChart()`
    - Registers the form submit and delete event handlers
    - Calls `init()` on `DOMContentLoaded`
    - _Requirements: 6.3, 6.4_

- [ ] 9. Final checkpoint — Ensure all tests pass and app is fully wired
  - Ensure all tests pass, ask the user if questions arise.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation at logical milestones
- Property tests use fast-check (minimum 100 iterations each); they can be run in a Node.js test runner against the pure functions extracted from `app.js`, or loaded via CDN in a browser test harness
- Unit tests cover specific examples and edge cases; property tests validate universal correctness across arbitrary inputs
- The `saveToStorage` / `loadFromStorage` functions must be tested with a mock `localStorage` to simulate unavailability

---

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["3.1"] },
    { "id": 2, "tasks": ["2.1", "3.2", "3.4"] },
    { "id": 3, "tasks": ["2.2", "3.3", "3.5", "3.6", "5.1", "7.1"] },
    { "id": 4, "tasks": ["5.2", "5.3", "5.4", "7.2", "7.3", "8.1"] },
    { "id": 5, "tasks": ["5.5", "5.6", "7.4", "8.2", "8.3"] },
    { "id": 6, "tasks": ["5.7", "5.8"] }
  ]
}
```
