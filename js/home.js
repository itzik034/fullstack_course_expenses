"use strict";

/**
 * Home Page 
**/

// Load the script after the DOM loaded
function init_home() {

// Set the elements variables
const expForm = document.getElementById("expForm");
const validationText = document.getElementById("validationText");
const expCategory = document.getElementById("expCategory");
const requiredIfOther = document.getElementById("requiredIfOther");
const expDescription = document.getElementById("expDescription");
const expAmount = document.getElementById("expAmount");
const expDate = document.getElementById("expDate");
const expTableBody = document.getElementById("expTableBody");

// Events listening
expCategory.addEventListener('change', checkOtherValid);
expForm.addEventListener('submit', expFormSubmit);
expDate.addEventListener('change', dateValidation);

/**
 * Validates description field based on category selection
 * If 'other' category is selected, description becomes required
 */
function checkOtherValid(event) {
    const category = expCategory.value;
    if(category === 'other') { markDescAsRequired() }
    else { markDescAsNotRequired() }
}

function markDescAsRequired() {
    requiredIfOther.innerText = '*';
    expDescription.required = true;
}

function markDescAsNotRequired() {
    requiredIfOther.innerText = '';
    expDescription.required = false;
}

/**
 * Retrieves all expenses from localStorage
 * @returns {Array} Array of expense objects, or empty array if none exist or error occurs
 */
function getLastExpenses() {
    const data = localStorage.getItem("expenses");
    
    if (data === null || data === undefined) {
        return [];
    }

    try {
        const json = JSON.parse(data);
        return Array.isArray(json) ? json : [];
    } catch (err) {
        console.error("Failed to parse JSON: ", err.message);
        return [];
    }
}

// Validates and saves form data to localStorage
function saveFormData() {
    const category = expCategory.value;
    const description = expDescription.value.trim(); // Use trim() to ignore whitespace
    const amount = expAmount.value;
    const date = expDate.value;

    // Validate required fields: Category, Amount, and Date are always required
    if(category === '' || amount === '' || date === '') {
        return false;
    }
    
    // Conditional validation: Description is required ONLY when category is "other"
    if(category === 'other' && description === '') {
        return 'Please provide a description when selecting \'Other\'.';
    }
    
    // Saving form data to localStorage
    const expenses = getLastExpenses();
    const expense = {
        category: category, 
        description: description, 
        amount: amount, 
        date: date
    };
    expenses.push(expense);
    const json = JSON.stringify(expenses);
    localStorage.setItem("expenses", json);
    
    console.log(json);

    // If everything went well return 'true'
    return true;
}

function clearForm() {
    expCategory.selectedIndex = 0;
    expDescription.value = '';
    expAmount.value = '';
    expDate.value = '';
}

window.editItem = (id, updatedExpense) => {
    let expenses = getLastExpenses();

    if (!updatedExpense) {
        return;
    }

    expenses[id] = {
        category: updatedExpense.category,
        description: updatedExpense.description,
        amount: updatedExpense.amount,
        date: updatedExpense.date
    };

    expenses = JSON.stringify(expenses);
    localStorage.setItem("expenses", expenses);
    updateTable();
}

// Delete an expense item with confirmation dialog
window.deleteItem = id => {
    // Show confirmation dialog before deleting
    const confirmed = confirm("Are you sure you want to delete this expense? This action cannot be undone.");
    
    // Only proceed if user confirmed
    if (!confirmed) {
        return;
    }
    
    let expenses = getLastExpenses();
    expenses.splice(id, 1);
    expenses = JSON.stringify(expenses);
    localStorage.setItem("expenses", expenses);
    updateTable();
}

function updateTable() {
    const data = getLastExpenses();
    let html = '';
    for(let i = 0; i < data.length; i++) {
        html += `
            <tr>
                <td>${data[i].category}</td>
                <td>${data[i].description}</td>
                <td>${data[i].amount}$</td>
                <td>${data[i].date}</td>
                <td>
                    <button class="editItem" onclick="window.startEditItem(${i}, this)">Edit</button> - 
                    <button class="deleteItem" onclick="window.deleteItem(${i})">Delete</button>
                </td>
            </tr>
        `;
    }
    expTableBody.innerHTML = html;
}

// Makes a table row editable by converting cells to input fields
window.startEditItem = (id, button) => {
    const row = button.closest('tr');
    if (!row) return;

    const categoryCell = row.cells[0];
    const descriptionCell = row.cells[1];
    const amountCell = row.cells[2];
    const dateCell = row.cells[3];
    const actionsCell = row.cells[4];

    const currentCategory = categoryCell.textContent.trim();
    const currentDescription = descriptionCell.textContent.trim();
    const currentAmount = amountCell.textContent.replace('$', '').trim();
    const currentDate = dateCell.textContent.trim();

    const categorySelectHtml = `
        <select>
            <option disabled value="">Select category...</option>
            <option value="Food"${currentCategory === 'Food' ? ' selected' : ''}>Food</option>
            <option value="Fuel"${currentCategory === 'Fuel' ? ' selected' : ''}>Fuel</option>
            <option value="Leisure"${currentCategory === 'Leisure' ? ' selected' : ''}>Leisure</option>
            <option value="Taxes"${currentCategory === 'Taxes' ? ' selected' : ''}>Taxes</option>
            <option value="Daily Life"${currentCategory === 'Daily Life' ? ' selected' : ''}>Daily Life</option>
            <option value="other"${currentCategory === 'other' ? ' selected' : ''}>Other...</option>
        </select>
    `;

    categoryCell.innerHTML = categorySelectHtml;
    descriptionCell.innerHTML = `<input type="text" value="${currentDescription}">`;
    amountCell.innerHTML = `<input type="number" step="0.01" min="0.01" value="${currentAmount}">`;
    dateCell.innerHTML = `<input type="date" value="${currentDate}">`;

    actionsCell.innerHTML = `
        <button class="saveItem" onclick="window.saveEditItem(${id}, this)">Save</button> - 
        <button class="cancelItem" onclick="window.cancelEditItem()">Cancel</button>
    `;
}

// Saves the edited expense data back to localStorage
window.saveEditItem = (id, button) => {
    const row = button.closest('tr');
    if (!row) return;

    const categoryInput = row.cells[0].querySelector('select');
    const descriptionInput = row.cells[1].querySelector('input');
    const amountInput = row.cells[2].querySelector('input');
    const dateInput = row.cells[3].querySelector('input');

    const updatedExpense = {
        category: categoryInput ? categoryInput.value : '',
        description: descriptionInput ? descriptionInput.value : '',
        amount: amountInput ? amountInput.value : '',
        date: dateInput ? dateInput.value : ''
    };

    window.editItem(id, updatedExpense);
}

window.cancelEditItem = () => {
    updateTable();
}

function expFormSubmit() {
    const formSaved = saveFormData();
    if(formSaved === true) { 
        // Form saved successfully
        validationText.innerText = '';
        validationText.style.display = 'none'; // Hide when empty
        clearForm();
        updateTable();
    } else { 
        // Validation failed - display appropriate error message
        if(typeof formSaved === 'string') {
            // Specific error message (e.g., for "Other" category)
            validationText.innerText = formSaved;
        } else {
            // Generic error message for other validation failures
            validationText.innerText = 'Please make sure that everything filled correctly';
        }
        validationText.style.display = 'block'; // Show when there's an error
    }
}

function dateValidation() {
    // Get today's date in HTML format
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const todayFormatted = `${yyyy}-${mm}-${dd}`;

    // Set the max date to today
    expDate.setAttribute('max', todayFormatted);
}

// On start functions
dateValidation();
updateTable();

}