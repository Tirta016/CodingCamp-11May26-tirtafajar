# Requirements Document

## Introduction

The Expense and Budget Visualizer is a client-side web application that allows users to track personal expenses, manage transactions, and visualize spending distribution by category. Built with plain HTML, CSS, and Vanilla JavaScript, it requires no backend server and stores all data in the browser's Local Storage. The app provides an input form for adding transactions, a scrollable transaction list with delete capability, a live total balance display, and a pie chart that updates automatically as data changes.

## Glossary

- **App**: The Expense and Budget Visualizer web application running in the browser.
- **Transaction**: A single expense entry consisting of an item name, a monetary amount, and a category.
- **Category**: A classification label for a transaction; one of: Food, Transport, or Fun.
- **Transaction_List**: The scrollable UI component that displays all stored transactions.
- **Balance_Display**: The UI component at the top of the page that shows the computed total of all transaction amounts.
- **Input_Form**: The UI form component used to enter and submit new transactions.
- **Validator**: The client-side logic responsible for checking that all required form fields are filled before submission.
- **Storage**: The browser's Local Storage API used to persist transaction data client-side.
- **Chart**: The pie chart component that visualizes spending distribution by category, rendered using Chart.js.
- **Chart_Renderer**: The logic responsible for computing category totals and rendering or updating the Chart.

---

## Requirements

### Requirement 1: Add a Transaction

**User Story:** As a user, I want to fill in a form with an item name, amount, and category so that I can record a new expense.

#### Acceptance Criteria

1. THE Input_Form SHALL contain a text field for item name (accepting up to 100 characters), a numeric field for amount, and a dropdown selector for category with options: Food, Transport, and Fun, plus a default placeholder option (e.g., "Select a category") that is not a valid selection.
2. WHEN the user submits the Input_Form with all fields validly filled, THE App SHALL add the transaction to the Transaction_List and persist it via Storage within 100ms.
3. WHEN the user submits the Input_Form with all fields validly filled, THE Input_Form SHALL reset the item name field to empty, the amount field to empty, and the category dropdown to its default placeholder state after successful submission.
4. IF the user submits the Input_Form with one or more empty fields or with the category set to the placeholder option, THEN THE Validator SHALL display an inline error message adjacent to each invalid field indicating it is required, and SHALL prevent the transaction from being added.
5. IF the user enters a value in the amount field that is non-numeric, less than 0.01, or greater than 999,999,999.99, THEN THE Validator SHALL display an inline error message on the amount field and SHALL prevent the transaction from being added.
6. IF Storage is unavailable when the user submits a valid transaction, THEN THE App SHALL display a visible error message informing the user that the transaction could not be saved, and SHALL not add the transaction to the Transaction_List.

---

### Requirement 2: Display Transaction List

**User Story:** As a user, I want to see all my recorded transactions in a scrollable list so that I can review my spending history.

#### Acceptance Criteria

1. THE Transaction_List SHALL display all stored transactions, each showing the item name, amount (formatted to 2 decimal places), and category.
2. WHILE the number of transactions exceeds the visible area of the Transaction_List, THE Transaction_List SHALL be scrollable to allow access to all entries without affecting the layout of other page sections.
3. WHEN a new transaction is added, THE Transaction_List SHALL update within 1 second to include the new entry without requiring a page reload.
4. THE Transaction_List SHALL display transactions ordered by the timestamp at which each transaction was recorded, with the most recently recorded entry appearing at the top.
5. WHEN no transactions exist, THE Transaction_List SHALL display a visible empty-state message (e.g., "No transactions yet") in place of transaction entries.

---

### Requirement 3: Delete a Transaction

**User Story:** As a user, I want to delete a transaction from the list so that I can correct mistakes or remove unwanted entries.

#### Acceptance Criteria

1. THE Transaction_List SHALL display a dedicated, visually identifiable interactive delete control (e.g., a button labelled "Delete" or an × icon) for each transaction entry.
2. WHEN the user activates the delete control for a transaction, THE App SHALL remove that transaction from the Transaction_List and write the updated transaction list to Storage.
3. WHEN a transaction is deleted, THE Balance_Display SHALL update to reflect the removal within 500 milliseconds.
4. WHEN a transaction is deleted, THE Chart SHALL update to reflect the new category distribution within 500 milliseconds.
5. IF Storage is unavailable when the user attempts to delete a transaction, THEN THE App SHALL display a visible error message informing the user that the deletion could not be saved, and SHALL not remove the transaction from the Transaction_List.

---

### Requirement 4: Display Total Balance

**User Story:** As a user, I want to see the total of all my expenses at the top of the page so that I can quickly understand my overall spending.

#### Acceptance Criteria

1. THE Balance_Display SHALL be positioned above the Transaction_List on the page.
2. THE Balance_Display SHALL show the sum of all transaction amounts, formatted to exactly 2 decimal places (e.g., "Total: $12.50").
3. WHEN a transaction is added, THE Balance_Display SHALL update its displayed total within 100ms without requiring a page reload.
4. WHEN a transaction is deleted, THE Balance_Display SHALL update its displayed total within 100ms without requiring a page reload.
5. WHEN no transactions exist, THE Balance_Display SHALL show a total of "0.00".

---

### Requirement 5: Visualize Spending by Category

**User Story:** As a user, I want to see a pie chart of my spending by category so that I can understand where my money is going.

#### Acceptance Criteria

1. THE Chart SHALL display a pie chart where each segment represents the proportion of the sum of all recorded transaction amounts attributed to each category: Food, Transport, and Fun.
2. WHEN a transaction is added, THE Chart_Renderer SHALL recompute category totals and update the Chart within 100ms without requiring a page reload.
3. WHEN a transaction is deleted, THE Chart_Renderer SHALL recompute category totals and update the Chart within 100ms without requiring a page reload.
4. WHEN only one or two categories have transactions, THE Chart SHALL display only the segments corresponding to categories with a non-zero total.
5. WHEN no transactions exist, THE Chart SHALL display a visible text message (e.g., "No data to display") in place of the pie chart.
6. WHEN a transaction's amount or category is changed, THE Chart_Renderer SHALL recompute category totals and update the Chart within 100ms without requiring a page reload.

---

### Requirement 6: Persist Data Across Sessions

**User Story:** As a user, I want my transactions to be saved so that my data is still available when I reopen the app.

#### Acceptance Criteria

1. WHEN a transaction is added, THE Storage SHALL write the updated transaction list to Local Storage within 100ms.
2. WHEN a transaction is deleted, THE Storage SHALL write the updated transaction list to Local Storage within 100ms.
3. WHEN the App is loaded or reloaded in the browser, THE App SHALL read all previously stored transactions from Local Storage and render them in the Transaction_List, Balance_Display, and Chart.
4. IF Local Storage is unavailable or returns data that cannot be parsed as a valid array of transaction objects, THEN THE App SHALL initialize with an empty transaction list and display a visible, non-modal warning message to the user that persists until dismissed or the page navigates away.

---

### Requirement 7: Responsive and Accessible UI

**User Story:** As a user, I want the app to be usable on different screen sizes and easy to navigate so that I can use it on any device.

#### Acceptance Criteria

1. THE App SHALL render without horizontal scrolling on viewport widths from 320px to 1920px.
2. THE App SHALL use a single CSS file inside the `css/` directory and a single JavaScript file inside the `js/` directory for all styling and logic respectively.
3. THE Input_Form, Transaction_List, Balance_Display, and Chart SHALL each be separated by a visible boundary or a gap of at least 16px, and section headings SHALL use a font size at least 4px larger than the body text font size.
4. THE App SHALL load and become interactive (defined as: the user is able to submit a transaction) within 3 seconds on a connection of at least 10 Mbps.
5. WHERE Chart.js is used as the charting library, THE App SHALL load Chart.js from a CDN without requiring a local build step or package manager.
6. THE Input_Form controls and Transaction_List delete controls SHALL be operable via keyboard alone, and each interactive element SHALL display a visible focus indicator when focused.
