"use strict";

/**
 * Filters Page
**/

// Make sure the script runs after DOM loaded
function init_filters() {

// Set the variables of DOM elements
const filterByAmountElement = document.getElementById("filterByAmount");
const filterByYearElement = document.getElementById("filterByYear");
const filterByMonthElement = document.getElementById("filterByMonth");
const filterByDayElement = document.getElementById("filterByDay");
const filteredTableBody = document.getElementById("filteredTableBody");
const resetFiltersButton = document.getElementById("resetFilters");

// Events listening
filterByAmountElement.addEventListener('input', filterByAmount);
filterByYearElement.addEventListener('change', filterByYear);
filterByMonthElement.addEventListener('change', filterByMonth);
filterByDayElement.addEventListener('change', filterByDay);
resetFiltersButton.addEventListener('click', resetTable);

/**
 * @returns {Array} of expense objects, or empty array if none exist or error occurs
 */
function getLastExpenses() {
    // Get the saved data
    const data = localStorage.getItem("expenses");
    
    // Make sure it's not empty
    if (data === null || data === undefined) {
        return [];
    }

    // Trying to return the parsed json (array) or empty array if failed
    try {
        const json = JSON.parse(data);
        return Array.isArray(json) ? json : [];
    } catch (err) {
        console.error("Failed to parse JSON: ", err.message);
        return [];
    }
}

// Loading the years filter
function loadYearFilter() {
    const expenses = getLastExpenses();
    const years = [];
    let html = '';

    for(let i = 0; i < expenses.length; i++) {
        const dateString = expenses[i].date;
        const dateObject = new Date(dateString);
        const year = dateObject.getFullYear();
        if(!years.includes(year)) {
            years.push(year);
        }
    }

    // Sort from lowest to highest
    years.sort((a, b) => a - b);
    for (let i = 0; i < years.length; i++) {
        const year = years[i];
        html += `<option value="${year}">${year}</option>`;
    }

    filterByYearElement.innerHTML += html;
}

// Loading the months filter
function loadMonthFilter(year) {
    const expenses = getLastExpenses();
    const months = [];
    let html = '';

    // Get the months of saved expenses and save them into 'months' array
    for(let i = 0; i < expenses.length; i++) {
        const dateString = expenses[i].date;
        const dateObject = new Date(dateString);
        const expenseYear = dateObject.getFullYear();

        // Add to the array only months of the selected year
        if(expenseYear === year) {
            // getMonth() returns number from 0-11 which represents the index in months array -  
            // that's why I added "+ 1"
            const month = dateObject.getMonth() + 1;
            
            if(!months.includes(month)) {
                months.push(month);
            }
        }
    }

    // reset the months selection element
    html = `<option value="" disabled selected>Filter by month...</option>`;
    filterByMonthElement.innerHTML = html;

    // Sort from lowest to highest
    months.sort((a, b) => a - b);
    for (let i = 0; i < months.length; i++) {
        html += `<option value="${months[i]}">${months[i]}</option>`;
    }

    // Add the months options to the select element
    filterByMonthElement.innerHTML = html;
    filterByMonthElement.removeAttribute('disabled');
}

// Loading the days filter
function loadDayFilter(year, month) {
    const expenses = getLastExpenses();
    const days = [];
    let html = '';

    // Get the days of saved expenses and save them into 'days' array
    for(let i = 0; i < expenses.length; i++) {
        // Get the expense date and take the year & month out of it into a variable
        const dateString = expenses[i].date;
        const dateObject = new Date(dateString);
        const expenseYear = dateObject.getFullYear();
        const expenseMonth = dateObject.getMonth() + 1;

        // Saving the relevant days into an array
        if(expenseYear === year && expenseMonth === month) {
            const day = dateObject.getDate();
            if(!days.includes(day)) {
                days.push(day);
            }
        }
    }

    // reset the days selection element
    html = `<option value="" disabled selected>Filter by day...</option>`;
    filterByDayElement.innerHTML = html;

    // Sort from lowest to highest
    days.sort((a, b) => a - b);
    for (let i = 0; i < days.length; i++) {
        html += `<option value="${days[i]}">${days[i]}</option>`;
    }

    // Add days as options to select day element
    filterByDayElement.innerHTML = html;
    filterByDayElement.removeAttribute('disabled');
}

/**
 * Filters expenses by minimum amount and resets other date-based filters
 * When amount filter is used, year/month/day filters are cleared
 */
function filterByAmount() {
    // Reset other filters when amount changes
    filterByYearElement.selectedIndex = 0;
    filterByMonthElement.selectedIndex = 0;
    filterByDayElement.selectedIndex = 0;
    filterByMonthElement.setAttribute('disabled', 'true');
    filterByDayElement.setAttribute('disabled', 'true');
    filterByMonthElement.innerHTML = '<option value="" disabled selected>Filter by month...</option>';
    filterByDayElement.innerHTML = '<option value="" disabled selected>Filter by day...</option>';
    
    // Get the selected amount and make sure it's not empty
    const typedAmount = Number(filterByAmountElement.value);
    if(!typedAmount) {
        // If amount is cleared, show all expenses
        loadFullTable();
        return;
    }
    
    // Filtering the expenses array and keeps only the expenses that lower than typed amount
    const exp = getLastExpenses();
    const filteredExp = exp.filter(expense => {
        const expAmount = expense.amount;
        return expAmount >= typedAmount;
    });
    loadTable(filteredExp);
}

// After selecting a year load only the relevant content into the table
function filterByYear() {
    // Get the selected year and make sure it's not empty
    const year = Number(filterByYearElement.value);
    if(!year) return;
    
    // Make sure that if year's changed days selection will be reset
    filterByDayElement.innerHTML = '<option value="" disabled selected>Filter by day...</option>';
    filterByDayElement.setAttribute('disabled', 'true');
    
    // Filtering the expenses array and keeps only the selected year's expenses
    const exp = getLastExpenses();
    const filteredExp = exp.filter(expense => {
        const expDate = new Date(expense.date);
        return expDate.getFullYear() === year;
    });
    loadTable(filteredExp);
    
    // After filtering the year - enable to filter by month
    loadMonthFilter(year);
}

// After selecting a month load only the relevant content in the table
function filterByMonth() {
    // Loading the selected year and month and make sure they're not empty
    const year = Number(filterByYearElement.value);
    const month = Number(filterByMonthElement.value);
    if(!year || !month) return;

    // Filtering the expenses array and keeps only the selected month & year's expenses
    const exp = getLastExpenses();
    const filteredExp = exp.filter(expense => {
        const expDate = new Date(expense.date);
        return expDate.getFullYear() === year && (expDate.getMonth() + 1) === month;
    });
    loadTable(filteredExp);

    // After filtering the month & year - enable to filter by day
    loadDayFilter(year, month);
}

// After selecting a day load only the relevant content in the table
function filterByDay() {
    const year = Number(filterByYearElement.value);
    const month = Number(filterByMonthElement.value);
    const day = Number(filterByDayElement.value);
    if(!year || !month || !day) return;
    
    // Filtering the expenses array and keeps only the selected month & year's expenses
    const exp = getLastExpenses();
    const filteredExp = exp.filter(expense => {
        const expDate = new Date(expense.date);
        return expDate.getFullYear() === year && 
               (expDate.getMonth() + 1) === month && 
               expDate.getDate() === day;
    });
    loadTable(filteredExp);
}

// Function to load the table from a filtered array
function loadTable(filter) {
    let html = '';
    for(let i = 0; i < filter.length; i++) {
        html += `
            <tr>
                <td>${filter[i].category}</td>
                <td>${filter[i].description}</td>
                <td>${filter[i].amount}$</td>
                <td>${filter[i].date}</td>
            </tr>
        `;
    }
    filteredTableBody.innerHTML = html;
}

// Function to load the full table, for using when page first loaded
function loadFullTable() {
    const exp = getLastExpenses();
    loadTable(exp);
}

// Reset the filters & table
function resetTable() {
    // Load the table without any filter
    loadFullTable();

    // Reset the filtering inputs
    filterByYearElement.selectedIndex = 0;
    filterByMonthElement.selectedIndex = 0;
    filterByDayElement.selectedIndex = 0;
    filterByAmountElement.value = '';
}

// Calling to an starting functions while page first loaded
loadYearFilter();
loadFullTable();

}