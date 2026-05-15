/* Expense & Budget Visualizer — app.js */

// === Constants ===

var STORAGE_KEY = "expense_transactions";
var CATEGORIES_KEY = "expense_categories";
var CATEGORIES = ["Food", "Transport", "Fun"];
var NAME_MAX = 100;
var AMOUNT_MIN = 0.01;
var AMOUNT_MAX = 999999999.99;

// === State ===

var transactions = [];
var currentSort = "date-desc"; // default sort

// === Storage ===

/**
 * Reads the transaction list from localStorage.
 * @returns {Transaction[]|null} Parsed array, or null if unavailable/invalid.
 */
function loadFromStorage() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return null;
    var parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed;
  } catch (e) {
    return null;
  }
}

/**
 * Serializes and writes the transaction list to localStorage.
 * @param {Transaction[]} transactions
 * @returns {boolean} true on success, false if localStorage is unavailable.
 */
function saveToStorage(transactions) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Loads custom categories from localStorage and merges with defaults.
 */
function loadCategories() {
  try {
    var raw = localStorage.getItem(CATEGORIES_KEY);
    if (!raw) return;
    var saved = JSON.parse(raw);
    if (!Array.isArray(saved)) return;
    saved.forEach(function(cat) {
      if (typeof cat === "string" && cat.trim().length > 0 && !CATEGORIES.includes(cat)) {
        CATEGORIES.push(cat);
      }
    });
  } catch (e) { /* ignore */ }
}

/**
 * Persists the current CATEGORIES array to localStorage.
 */
function saveCategories() {
  try {
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(CATEGORIES));
  } catch (e) { /* ignore */ }
}

/**
 * Rebuilds the #category select options from the current CATEGORIES array.
 */
function refreshCategoryDropdown() {
  var select = document.getElementById("category");
  if (!select) return;
  var current = select.value;
  // Remove all options except the placeholder
  while (select.options.length > 1) {
    select.remove(1);
  }
  CATEGORIES.forEach(function(cat) {
    var opt = document.createElement("option");
    opt.value = cat;
    opt.textContent = cat;
    select.appendChild(opt);
  });
  // Restore selection if still valid
  if (current && CATEGORIES.includes(current)) {
    select.value = current;
  }
}

// === Validator ===

/**
 * Validates the add-transaction form fields.
 * @param {string} name
 * @param {string|number} amount
 * @param {string} category
 * @returns {{ valid: boolean, errors: { name?: string, amount?: string, category?: string } }}
 */
function validateForm(name, amount, category) {
  var errors = {};

  // Validate name
  var trimmedName = typeof name === "string" ? name.trim() : "";
  if (trimmedName.length === 0) {
    errors.name = "Item name is required.";
  } else if (trimmedName.length > NAME_MAX) {
    errors.name = "Item name must be 100 characters or fewer.";
  }

  // Validate amount
  var numAmount = Number(amount);
  if (amount === "" || amount === null || amount === undefined || isNaN(numAmount)) {
    errors.amount = "Amount must be a valid number.";
  } else if (numAmount < AMOUNT_MIN) {
    errors.amount = "Amount must be at least 0.01.";
  } else if (numAmount > AMOUNT_MAX) {
    errors.amount = "Amount must be no greater than 999,999,999.99.";
  }

  // Validate category
  if (!CATEGORIES.includes(category)) {
    errors.category = "Please select a valid category.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors: errors
  };
}

// === State Updaters ===

/**
 * Creates a new Transaction, persists the updated list, and re-renders.
 * If saveToStorage returns false, shows #storage-error and leaves state/DOM unchanged.
 *
 * @param {string}        name     - Item name (already validated)
 * @param {string|number} amount   - Positive number (already validated)
 * @param {string}        category - One of "Food" | "Transport" | "Fun"
 */
function addTransaction(name, amount, category) {
  // Generate a UUID: use crypto.randomUUID() when available, otherwise a simple fallback
  var id;
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    id = crypto.randomUUID();
  } else {
    id =
      Date.now().toString(16) +
      "-" +
      Math.random().toString(16).slice(2) +
      "-" +
      Math.random().toString(16).slice(2) +
      "-" +
      Math.random().toString(16).slice(2);
  }

  var newTransaction = {
    id: id,
    name: name.trim(),
    amount: Number(amount),
    category: category,
    timestamp: Date.now()
  };

  // Produce a new array (immutable update)
  var newTransactions = transactions.concat([newTransaction]);

  // Attempt to persist; abort if storage is unavailable
  var saved = saveToStorage(newTransactions);
  if (!saved) {
    var storageError = document.getElementById("storage-error");
    if (storageError) {
      storageError.textContent =
        "Unable to save transaction: storage is unavailable.";
      storageError.hidden = false;
    }
    return;
  }

  // Commit state and re-render
  transactions = newTransactions;
  renderList();
  renderBalance();
  renderChart();
}

/**
 * Removes the transaction with the given id, persists the updated list, and re-renders.
 * If saveToStorage returns false, shows #storage-error and leaves state/DOM unchanged.
 *
 * @param {string} id - The id of the transaction to remove
 */
function deleteTransaction(id) {
  // Produce a new array without the matching entry (immutable update)
  var newTransactions = transactions.filter(function (tx) {
    return tx.id !== id;
  });

  // Attempt to persist; abort if storage is unavailable
  var saved = saveToStorage(newTransactions);
  if (!saved) {
    var storageError = document.getElementById("storage-error");
    if (storageError) {
      storageError.textContent =
        "Unable to save changes: storage is unavailable.";
      storageError.hidden = false;
    }
    return;
  }

  // Commit state and re-render
  transactions = newTransactions;
  renderList();
  renderBalance();
  renderChart();
}

// === Renderers ===

/**
 * Clears and re-renders the #transaction-list DOM.
 * Sorts transactions by timestamp descending (most recent first).
 * Shows #empty-list-msg when there are no transactions; hides it otherwise.
 */
function renderList() {
  var list = document.getElementById("transaction-list");
  var emptyMsg = document.getElementById("empty-list-msg");

  // Remove all existing listitem entries (keep #empty-list-msg in the DOM)
  var existingItems = list.querySelectorAll('[role="listitem"]');
  for (var i = 0; i < existingItems.length; i++) {
    list.removeChild(existingItems[i]);
  }

  if (transactions.length === 0) {
    emptyMsg.hidden = false;
    return;
  }

  emptyMsg.hidden = true;

  // Sort a copy based on currentSort
  var sorted = transactions.slice().sort(function (a, b) {
    if (currentSort === "amount-desc") return b.amount - a.amount;
    if (currentSort === "amount-asc")  return a.amount - b.amount;
    if (currentSort === "category-asc") return a.category.localeCompare(b.category);
    // default: date-desc
    return b.timestamp - a.timestamp;
  });
  
  for (var j = 0; j < sorted.length; j++) {
    var tx = sorted[j];

    var entry = document.createElement("div");
    entry.setAttribute("role", "listitem");
    entry.classList.add("transaction-entry"); // Ensures the card has the right layout

    var nameSpan = document.createElement("span");
    nameSpan.classList.add("entry-name");         // THIS FIXES SPACING
    nameSpan.textContent = tx.name;

    var amountSpan = document.createElement("span");
    amountSpan.classList.add("entry-amount");     // THIS FIXES ALIGNMENT
    amountSpan.textContent = "Rp " + tx.amount.toLocaleString('id-ID');
    
    var categorySpan = document.createElement("span");
    categorySpan.classList.add("entry-category"); // THIS LINE IS CRITICAL
    categorySpan.textContent = tx.category;

    var deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-btn";
    deleteBtn.setAttribute("data-id", tx.id);
    deleteBtn.setAttribute("aria-label", "Delete " + tx.name);
    deleteBtn.textContent = "Delete";

    entry.appendChild(nameSpan);
    entry.appendChild(amountSpan);
    entry.appendChild(categorySpan);
    entry.appendChild(deleteBtn);

    list.appendChild(entry);  
    }
  }
/**
 * Computes the total balance from a transaction array.
 * Returns the sum of all `amount` fields formatted to exactly 2 decimal places.
 * Returns "0.00" for an empty array.
 * @param {object[]} txs
 * @returns {string}
 */
function computeBalance(txs) {
  if (!Array.isArray(txs) || txs.length === 0) {
    return 0; // Return number 0 instead of string "0.00"
  }
  var sum = 0;
  for (var i = 0; i < txs.length; i++) {
    sum += txs[i].amount;
  }
  return sum; // Return the raw sum
}
/**
 * Reads the in-memory transactions array, computes the total balance,
 * and updates the #balance-display element's text content to "Total: $X.XX".
 */
function renderBalance() {
  var display = document.getElementById("balance-display");
  display.textContent = "Total: Rp " + computeBalance(transactions).toLocaleString('id-ID');
}

/**
 * Computes the total amount spent per category from a transaction array.
 * Returns an object with keys for each category, each initialized to 0 and
 * incremented by the `amount` of every matching transaction.
 *
 * @param {object[]} txs - Array of Transaction objects
 * @returns {{ Food: number, Transport: number, Fun: number }}
 */
function computeCategoryTotals(txs) {
  var totals = { Food: 0, Transport: 0, Fun: 0 };
  if (!Array.isArray(txs)) return totals;
  for (var i = 0; i < txs.length; i++) {
    var tx = txs[i];
    if (tx.category === "Food") {
      totals.Food += tx.amount;
    } else if (tx.category === "Transport") {
      totals.Transport += tx.amount;
    } else if (tx.category === "Fun") {
      totals.Fun += tx.amount;
    }
  }
  return totals;
}

// Module-level Chart.js instance tracker
var chartInstance = null;

/**
 * Computes category totals, filters to non-zero categories, then creates or
 * updates a Chart.js pie chart on #spending-chart.
 *
 * - If no categories have a non-zero total: destroys any existing chart instance,
 *   hides #spending-chart, shows #chart-empty-msg.
 * - Otherwise: hides #chart-empty-msg, shows #spending-chart, creates or updates
 *   the Chart.js pie chart with the filtered labels and data.
 * - Wraps Chart.js instantiation in try/catch; on ReferenceError shows #chart-empty-msg.
 */
function renderChart() {
  var totals = computeCategoryTotals(transactions);

  // Filter to only categories with total > 0
  var labels = [];
  var data = [];
  var allCategories = ["Food", "Transport", "Fun"];
  for (var i = 0; i < allCategories.length; i++) {
    var cat = allCategories[i];
    if (totals[cat] > 0) {
      labels.push(cat);
      data.push(totals[cat]);
    }
  }

  var canvas = document.getElementById("spending-chart");
  var emptyMsg = document.getElementById("chart-empty-msg");

  if (labels.length === 0) {
    // No data — destroy existing instance, hide canvas, show empty message
    if (chartInstance) {
      chartInstance.destroy();
      chartInstance = null;
    }
    if (canvas) canvas.hidden = true;
    if (emptyMsg) emptyMsg.hidden = false;
    return;
  }

  // Has data — hide empty message, show canvas
  if (emptyMsg) emptyMsg.hidden = true;
  if (canvas) canvas.hidden = false;

  try {
    if (chartInstance) {
      // Update existing chart in place
      chartInstance.data.labels = labels;
      chartInstance.data.datasets[0].data = data;
      chartInstance.update();
    } else {
      // Create a new Chart.js instance
      chartInstance = new Chart(canvas, {
        type: "pie",
        data: {
          labels: labels,
          datasets: [
            {
              data: data,
              backgroundColor: ["#FF6384", "#36A2EB", "#FFCE56"]
            }
          ]
        },
        options: {
          responsive: true
        }
      });
    }
  } catch (e) {
    // Chart.js not available (CDN load failure) — show empty message
    if (e instanceof ReferenceError) {
      if (canvas) canvas.hidden = true;
      if (emptyMsg) emptyMsg.hidden = false;
    }
  }
}

// === Event Handlers ===

/**
 * Handles the #transaction-form submit event.
 * Validates inputs, shows inline errors on failure, or adds the transaction
 * and resets the form on success.
 * Requirements: 1.2, 1.3, 1.4, 1.5, 1.6
 */
function handleFormSubmit(event) {
  event.preventDefault();

  var nameInput = document.getElementById("item-name");
  var amountInput = document.getElementById("amount");
  var categoryInput = document.getElementById("category");

  var name = nameInput.value;
  var amount = amountInput.value;
  var category = categoryInput.value;

  var result = validateForm(name, amount, category);

  var errorName = document.getElementById("error-item-name");
  var errorAmount = document.getElementById("error-amount");
  var errorCategory = document.getElementById("error-category");

  if (!result.valid) {
    // Render inline errors for each invalid field
    errorName.textContent = result.errors.name || "";
    errorAmount.textContent = result.errors.amount || "";
    errorCategory.textContent = result.errors.category || "";
    return;
  }

  // Clear all error spans
  errorName.textContent = "";
  errorAmount.textContent = "";
  errorCategory.textContent = "";

  // Add the transaction (handles storage and re-render internally)
  addTransaction(name, amount, category);

  // Reset form fields to default state
  nameInput.value = "";
  amountInput.value = "";
  categoryInput.value = "";
}

/**
 * Handles delete button clicks on #transaction-list via event delegation.
 * Identifies clicks on elements with class "delete-btn" or a data-id attribute,
 * then calls deleteTransaction with the transaction id.
 * Requirements: 3.2, 3.3, 3.4, 3.5
 */
function handleListClick(event) {
  var target = event.target;

  // Support both class-based and data-id-based identification
  if (
    target.classList.contains("delete-btn") ||
    target.hasAttribute("data-id")
  ) {
    var id = target.getAttribute("data-id");
    if (id) {
      deleteTransaction(id);
    }
  }
}

/**
 * Handles sort dropdown changes.
 */
function handleSortChange(event) {
  currentSort = event.target.value;
  renderList();
}

/**
 * Handles adding a custom category.
 */
function handleAddCategory() {
  var input = document.getElementById("new-category-input");
  var errorSpan = document.getElementById("error-new-category");
  var raw = input.value.trim();

  if (!raw) {
    errorSpan.textContent = "Category name cannot be empty.";
    return;
  }
  if (raw.length > 30) {
    errorSpan.textContent = "Category name must be 30 characters or fewer.";
    return;
  }
  if (CATEGORIES.map(function(c){ return c.toLowerCase(); }).includes(raw.toLowerCase())) {
    errorSpan.textContent = "That category already exists.";
    return;
  }

  errorSpan.textContent = "";
  CATEGORIES.push(raw);
  saveCategories();
  refreshCategoryDropdown();

  // Auto-select the new category
  var select = document.getElementById("category");
  if (select) select.value = raw;

  input.value = "";
}

// === Init ===

/**
 * Initialises the application:
 *  1. Loads persisted transactions from localStorage.
 *  2. If valid array: restores in-memory state.
 *     If null (parse error / unavailable): resets to [] and shows warning banner.
 *  3. Renders list, balance, and chart.
 *  4. Registers the form submit handler and the delete event-delegation handler.
 * Requirements: 6.3, 6.4
 */
function init() {
  var loaded = loadFromStorage();

  if (Array.isArray(loaded)) {
    transactions = loaded;
  } else {
    transactions = [];

    // Show persistent, non-modal warning banner
    var warning = document.getElementById("storage-warning");
    if (warning) {
      warning.hidden = false;

      // Wire up the dismiss button
      var dismissBtn = document.getElementById("storage-warning-dismiss");
      if (dismissBtn) {
        dismissBtn.addEventListener("click", function () {
          warning.hidden = true;
        });
      }
    }
  }

  // Load custom categories and rebuild dropdown
  loadCategories();
  refreshCategoryDropdown();

  // Render all components
  renderList();
  renderBalance();
  renderChart();

  // Register event handlers
  var form = document.getElementById("transaction-form");
  if (form) {
    form.addEventListener("submit", handleFormSubmit);
  }

  var list = document.getElementById("transaction-list");
  if (list) {
    list.addEventListener("click", handleListClick);
  }

  // Sort control
  var sortSelect = document.getElementById("sort-select");
  if (sortSelect) {
    sortSelect.addEventListener("change", handleSortChange);
  }

  // Add custom category button
  var addCatBtn = document.getElementById("add-category-btn");
  if (addCatBtn) {
    addCatBtn.addEventListener("click", handleAddCategory);
  }

  // Allow pressing Enter in the new-category input
  var newCatInput = document.getElementById("new-category-input");
  if (newCatInput) {
    newCatInput.addEventListener("keydown", function(e) {
      if (e.key === "Enter") {
        e.preventDefault();
        handleAddCategory();
      }
    });
  }

  // Dark mode toggle
  var toggleSwitch = document.querySelector('#checkbox');
  if (toggleSwitch) {
    toggleSwitch.addEventListener('change', function(e) {
      if (e.target.checked) {
        document.body.classList.add('dark-mode');
      } else {
        document.body.classList.remove('dark-mode');
      }
    });
  }
}

// Wire init to DOMContentLoaded
document.addEventListener("DOMContentLoaded", init);
