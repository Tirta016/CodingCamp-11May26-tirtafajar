# Design Document: Expense and Budget Visualizer

## Overview

The Expense and Budget Visualizer is a single-page, client-side web application built with plain HTML, CSS, and Vanilla JavaScript. There is no backend, no build toolchain, and no package manager. All data is persisted in the browser's Local Storage. The app allows users to add and delete expense transactions, view a running total balance, and see a live pie chart of spending by category powered by Chart.js loaded from a CDN.

The architecture is deliberately simple: one HTML file, one CSS file (`css/styles.css`), and one JavaScript file (`js/app.js`). All application logic lives in `app.js`, which is structured as a set of pure-ish functions organized around four concerns: storage, state, rendering, and event handling.

### Key Design Decisions

- **No framework**: Vanilla JS keeps the dependency surface minimal and avoids a build step.
- **Single JS module**: All logic in one file avoids module bundling complexity while keeping the code organized through clear function naming and section comments.
- **Immutable state updates**: The in-memory transaction array is never mutated in place; every change produces a new array, which is then persisted and used to re-render.
- **Chart.js from CDN**: Loaded via a `<script>` tag in `index.html`; no local install required.
- **Local Storage as the source of truth on load**: On startup the app reads from Local Storage and rebuilds in-memory state from it.

---

## Architecture

The application follows a unidirectional data flow:

```
User Action
    │
    ▼
Event Handler (js/app.js)
    │
    ├─► Validator (validate inputs)
    │
    ├─► State Update (add/delete transaction → new array)
    │
    ├─► Storage (write to Local Storage)
    │
    └─► Renderer (update DOM: list, balance, chart)
```

```mermaid
flowchart TD
    A[User Interaction] --> B[Event Handler]
    B --> C{Validate}
    C -- invalid --> D[Show Inline Errors]
    C -- valid --> E[Update State Array]
    E --> F[Persist to Local Storage]
    F --> G[Re-render Transaction List]
    F --> H[Re-render Balance Display]
    F --> I[Re-render Pie Chart]
```

On page load, a separate initialization path reads Local Storage, populates the in-memory state, and triggers the same renderers.

```mermaid
flowchart TD
    Load[Page Load] --> R[Read Local Storage]
    R -- parse ok --> S[Populate State]
    R -- parse error / unavailable --> W[Show Warning, Empty State]
    S --> G[Render Transaction List]
    S --> H[Render Balance Display]
    S --> I[Render Pie Chart]
```

---

## Components and Interfaces

### HTML Structure (`index.html`)

```
<body>
  <header>
    <h1>Expense & Budget Visualizer</h1>
    <div id="balance-display">Total: $0.00</div>
  </header>

  <main>
    <section id="form-section">
      <h2>Add Transaction</h2>
      <form id="transaction-form">
        <label for="item-name">Item Name</label>
        <input id="item-name" type="text" maxlength="100" />
        <span id="error-item-name" class="error-msg" aria-live="polite"></span>

        <label for="amount">Amount</label>
        <input id="amount" type="number" step="0.01" />
        <span id="error-amount" class="error-msg" aria-live="polite"></span>

        <label for="category">Category</label>
        <select id="category">
          <option value="">Select a category</option>
          <option value="Food">Food</option>
          <option value="Transport">Transport</option>
          <option value="Fun">Fun</option>
        </select>
        <span id="error-category" class="error-msg" aria-live="polite"></span>

        <button type="submit">Add</button>
      </form>
      <div id="storage-error" class="storage-error" hidden></div>
    </section>

    <section id="chart-section">
      <h2>Spending by Category</h2>
      <div id="chart-empty-msg">No data to display</div>
      <canvas id="spending-chart" aria-label="Spending pie chart" role="img"></canvas>
    </section>

    <section id="list-section">
      <h2>Transactions</h2>
      <div id="transaction-list" role="list">
        <p id="empty-list-msg">No transactions yet</p>
      </div>
    </section>
  </main>
</body>
```

### JavaScript Module (`js/app.js`)

The file is organized into clearly commented sections:

| Section | Responsibility |
|---|---|
| **Constants** | Storage key, category list, validation limits |
| **State** | In-memory `transactions` array |
| **Storage** | `loadFromStorage()`, `saveToStorage(transactions)` |
| **Validator** | `validateForm(name, amount, category)` → `{ valid, errors }` |
| **State Updaters** | `addTransaction(tx)`, `deleteTransaction(id)` |
| **Renderers** | `renderList()`, `renderBalance()`, `renderChart()` |
| **Event Handlers** | Form submit, delete button clicks |
| **Init** | `init()` called on `DOMContentLoaded` |

#### Public-facing function signatures

```js
// Storage
function loadFromStorage()          // → Transaction[] | null
function saveToStorage(transactions) // → boolean (false if unavailable)

// Validation
function validateForm(name, amount, category)
// → { valid: boolean, errors: { name?: string, amount?: string, category?: string } }

// State
function addTransaction(name, amount, category)
// → Transaction  (creates id + timestamp, appends to state, saves, re-renders)

function deleteTransaction(id)
// → void  (filters state, saves, re-renders)

// Renderers
function renderList()     // → void  (rebuilds #transaction-list DOM)
function renderBalance()  // → void  (updates #balance-display text)
function renderChart()    // → void  (creates or updates Chart.js instance)

// Init
function init()           // → void  (called on DOMContentLoaded)
```

### CSS File (`css/styles.css`)

Organized into sections:

1. **Reset / base** — box-sizing, font, margin/padding reset
2. **Layout** — flexbox column for `<main>`, gap ≥ 16px between sections
3. **Header / Balance Display** — sticky or top-positioned balance
4. **Form** — label/input/select/button styling, error message styling (`.error-msg`)
5. **Transaction List** — scrollable container (`overflow-y: auto`, `max-height`), individual entry layout
6. **Chart** — canvas sizing, empty-state message
7. **Responsive** — `@media` breakpoints for 320px, 768px, 1024px, 1920px
8. **Focus indicators** — `:focus-visible` outlines for all interactive elements

---

## Data Models

### Transaction Object

```js
/**
 * @typedef {Object} Transaction
 * @property {string}  id        - UUID v4 (crypto.randomUUID() or fallback)
 * @property {string}  name      - Item name, 1–100 characters
 * @property {number}  amount    - Positive number, 0.01–999999999.99
 * @property {string}  category  - One of: "Food" | "Transport" | "Fun"
 * @property {number}  timestamp - Date.now() at time of creation (ms since epoch)
 */
```

### Local Storage Schema

- **Key**: `"expense_transactions"`
- **Value**: JSON-serialized `Transaction[]`

```json
[
  {
    "id": "a1b2c3d4-...",
    "name": "Lunch",
    "amount": 12.50,
    "category": "Food",
    "timestamp": 1716000000000
  }
]
```

On load, the stored string is parsed with `JSON.parse`. If parsing throws or the result is not an array, the app falls back to an empty array and shows a warning.

### Validation Rules

| Field | Rule |
|---|---|
| `name` | Non-empty string after trim; max 100 characters |
| `amount` | Numeric; ≥ 0.01; ≤ 999,999,999.99 |
| `category` | One of `"Food"`, `"Transport"`, `"Fun"` (not empty string) |

### Category Totals (computed, not stored)

```js
/**
 * @typedef {Object} CategoryTotals
 * @property {number} Food
 * @property {number} Transport
 * @property {number} Fun
 */
function computeCategoryTotals(transactions) // → CategoryTotals
```

This is computed fresh from the in-memory array every time `renderChart()` is called.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

**Property Reflection Summary**: After prework analysis, the following consolidations were made:
- Requirements 6.1, 6.2, and 6.3 all reduce to the same serialization round-trip property → consolidated into Property 1.
- Requirement 4.5 (balance = 0 on empty array) is an edge case of Property 2 (balance = sum) when the array is empty → dropped as a separate property; covered by Property 2's generator including empty arrays.
- Requirements 2.1 (list renders all fields) and 3.1 (each entry has a delete control) are both about rendering completeness of a single list entry → consolidated into Property 9.

---

### Property 1: Transaction serialization round-trip

*For any* array of valid Transaction objects, serializing it to a JSON string and deserializing it back should produce an array that is deeply equal to the original — preserving all fields (`id`, `name`, `amount`, `category`, `timestamp`) for every entry.

**Validates: Requirements 6.1, 6.2, 6.3**

---

### Property 2: Balance equals sum of amounts

*For any* array of transactions (including the empty array), the computed balance should equal the arithmetic sum of all `amount` fields in the array, formatted to exactly 2 decimal places. When the array is empty the result should be `"0.00"`.

**Validates: Requirements 4.2, 4.3, 4.4, 4.5**

---

### Property 3: Adding a valid transaction grows the list by one

*For any* valid transaction input (non-empty name after trim, amount between 0.01 and 999,999,999.99, category one of Food/Transport/Fun), calling `addTransaction` should result in the in-memory transaction array having exactly one more entry than before, and the new entry should be retrievable by its id.

**Validates: Requirements 1.2, 2.3**

---

### Property 4: Whitespace-only or empty name is rejected

*For any* string composed entirely of whitespace characters (spaces, tabs, newlines) or the empty string, submitting it as the item name should cause the Validator to return `valid: false` with an error on the `name` field, and the transaction array should remain unchanged.

**Validates: Requirements 1.4**

---

### Property 5: Out-of-range amount is rejected

*For any* numeric value that is less than 0.01 or greater than 999,999,999.99, submitting it as the amount should cause the Validator to return `valid: false` with an error on the `amount` field, and the transaction array should remain unchanged.

**Validates: Requirements 1.5**

---

### Property 6: Deleting a transaction shrinks the list by one and removes the entry

*For any* non-empty transaction array, calling `deleteTransaction(id)` with the id of an existing transaction should result in the array having exactly one fewer entry, and no entry in the resulting array should have the deleted id.

**Validates: Requirements 3.2**

---

### Property 7: Category totals are consistent with the transaction array

*For any* array of transactions, the sum of all per-category values returned by `computeCategoryTotals(transactions)` should equal the sum of all `amount` fields in the array. Each category's total should equal the sum of amounts of only those transactions belonging to that category.

**Validates: Requirements 5.1, 5.2, 5.3**

---

### Property 8: Chart data includes only non-zero categories

*For any* transaction array, the labels and data arrays passed to Chart.js by `renderChart()` should contain only the categories whose computed total is strictly greater than zero. Categories with a zero total should be absent from the chart data entirely.

**Validates: Requirements 5.4**

---

### Property 9: Each rendered transaction entry contains all required fields and a delete control

*For any* non-empty transaction array, calling `renderList()` should produce a DOM where every transaction entry displays the item name, the amount formatted to exactly 2 decimal places, the category, and a focusable delete control whose activation identifies the correct transaction id.

**Validates: Requirements 2.1, 3.1**

---

### Property 10: Transaction list is ordered by timestamp descending

*For any* array of transactions with distinct timestamps, the rendered list should display entries in descending timestamp order — the most recently created transaction appears first.

**Validates: Requirements 2.4**

---

## Error Handling

### Storage Unavailable

Local Storage can be unavailable (e.g., private browsing with storage blocked, quota exceeded). Both `saveToStorage` and `loadFromStorage` are wrapped in `try/catch`:

- **On save failure**: The transaction is NOT added to the in-memory state or the DOM. A visible error message is shown in `#storage-error`.
- **On load failure / corrupt data**: The app initializes with an empty array and shows a persistent, non-modal warning banner that the user can dismiss.

### Validation Errors

Inline error messages are rendered adjacent to each invalid field using `<span class="error-msg" aria-live="polite">`. This ensures screen readers announce errors without a page reload. Errors are cleared on the next valid submission attempt.

### Chart.js Load Failure

If Chart.js fails to load from CDN (network error), `renderChart()` will catch the `ReferenceError` on `Chart` and display the empty-state message (`#chart-empty-msg`) instead of crashing.

### Invalid Stored Data

If `JSON.parse` succeeds but the result is not an array (e.g., a stored string or object), the app treats it as corrupt and falls back to an empty array with a warning.

---

## Testing Strategy

### Unit Tests (example-based)

Focus on specific behaviors and edge cases:

- `validateForm` with all valid inputs → `{ valid: true }`
- `validateForm` with empty name → error on `name` field
- `validateForm` with amount = 0 → error on `amount` field
- `validateForm` with amount = 1000000000 → error on `amount` field
- `validateForm` with placeholder category → error on `category` field
- `computeCategoryTotals` with mixed transactions → correct per-category sums
- `computeCategoryTotals` with empty array → all zeros
- `renderBalance` with empty array → displays `"0.00"`
- `loadFromStorage` with corrupt JSON → returns `null`
- `saveToStorage` when `localStorage.setItem` throws → returns `false`

### Property-Based Tests

Property-based testing is appropriate here because the core logic (validation, balance computation, category totals, serialization) consists of pure functions whose correctness should hold across a wide range of inputs.

**Library**: [fast-check](https://github.com/dubzzz/fast-check) (can be loaded from CDN or used in a Node test runner for the pure functions).

Each property test runs a minimum of **100 iterations**.

Tag format for each test: `Feature: expense-budget-visualizer, Property {N}: {property_text}`

| Property | Test Description |
|---|---|
| P1: Serialization round-trip | Generate random `Transaction[]`, serialize → deserialize, assert deep equality of all fields |
| P2: Balance equals sum | Generate random `Transaction[]` (including empty), assert `computeBalance(txs) === sum(txs.map(t => t.amount)).toFixed(2)` |
| P3: Add grows list | Generate valid (name, amount, category) inputs, call `addTransaction`, assert `length === prev + 1` and new id present |
| P4: Whitespace name rejected | Generate whitespace-only strings, assert `validateForm(ws, 1, "Food").valid === false` and array unchanged |
| P5: Out-of-range amount rejected | Generate amounts < 0.01 or > 999999999.99, assert `validateForm("x", amt, "Food").valid === false` and array unchanged |
| P6: Delete shrinks list | Generate non-empty `Transaction[]`, pick random id, call `deleteTransaction`, assert `length === prev - 1` and id absent |
| P7: Category totals consistent | Generate `Transaction[]`, assert `sum(Object.values(computeCategoryTotals(txs))) === sum(txs.map(t => t.amount))` and per-category sums correct |
| P8: Chart only non-zero categories | Generate `Transaction[]` using subset of categories, assert chart data labels contain only categories where total > 0 |
| P9: List renders complete entry | Generate non-empty `Transaction[]`, call `renderList()`, assert each entry shows name, formatted amount, category, and delete control |
| P10: List ordered by timestamp desc | Generate `Transaction[]` with distinct timestamps, call `renderList()`, assert rendered order matches descending timestamp sort |

### Integration / Smoke Tests

- App loads in browser without JS errors (smoke)
- Chart.js renders a pie chart after adding one transaction of each category (integration example)
- Transactions survive a page reload (Local Storage round-trip, integration example)
- Deleting all transactions shows empty-state messages in both list and chart (integration example)

### Accessibility Checks

- All form controls have associated `<label>` elements
- Error messages use `aria-live="polite"`
- Delete buttons have descriptive `aria-label` attributes (e.g., `aria-label="Delete Lunch"`)
- Focus indicators are visible on all interactive elements (manual check)
- Keyboard-only navigation covers form submission and transaction deletion (manual check)
