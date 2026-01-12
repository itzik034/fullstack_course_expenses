"use strict";

/**
 * Graphs & Statistics Page 
**/

// Load the script after the DOM loaded
function init_graphs() {

// Dynamically loads external JavaScript libraries
function loadScript(src) {
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src;
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
    });
}

// Load libraries and then initialize
async function initializeGraphs() {
    // Check if libraries are already loaded
    if (typeof Chart === 'undefined') {
        await loadScript('lib/chart.umd.js');
    }
    if (typeof window.jspdf === 'undefined') {
        await loadScript('lib/jspdf.umd.min.js');
    }
    
    // Now initialize the graphs
    initializeGraphsContent();
}

function initializeGraphsContent() {

// Set the elements variables
const filterStartDate = document.getElementById("filterStartDate");
const filterEndDate = document.getElementById("filterEndDate");
const filterCategory = document.getElementById("filterCategory");
const resetFiltersButton = document.getElementById("resetFilters");
const exportPDFButton = document.getElementById("exportPDF");
const exportCSVButton = document.getElementById("exportCSV");

// Chart variables
let pieChart = null;
let barChart = null;

// Events listening
filterStartDate.addEventListener('change', applyFilters);
filterEndDate.addEventListener('change', applyFilters);
filterCategory.addEventListener('change', applyFilters);
resetFiltersButton.addEventListener('click', resetFilters);
exportPDFButton.addEventListener('click', exportToPDF);
exportCSVButton.addEventListener('click', exportToCSV);

// Get the saved expenses from localStorage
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

// Filter expenses based on date range and category
function filterExpenses(expenses) {
    let filtered = [...expenses];
    
    // Filter by start date
    if (filterStartDate.value) {
        const startDate = new Date(filterStartDate.value);
        filtered = filtered.filter(expense => {
            const expenseDate = new Date(expense.date);
            return expenseDate >= startDate;
        });
    }
    
    // Filter by end date
    if (filterEndDate.value) {
        const endDate = new Date(filterEndDate.value);
        endDate.setHours(23, 59, 59, 999); // Include the entire end date
        filtered = filtered.filter(expense => {
            const expenseDate = new Date(expense.date);
            return expenseDate <= endDate;
        });
    }
    
    // Filter by category
    if (filterCategory.value) {
        filtered = filtered.filter(expense => expense.category === filterCategory.value);
    }
    
    return filtered;
}

// Calculate category totals
function calculateCategoryTotals(expenses) {
    const totals = {
        'Food': 0,
        'Fuel': 0,
        'Leisure': 0,
        'Taxes': 0,
        'Daily Life': 0,
        'other': 0
    };
    
    expenses.forEach(expense => {
        const category = expense.category || 'other';
        const amount = parseFloat(expense.amount) || 0;
        if (totals.hasOwnProperty(category)) {
            totals[category] += amount;
        } else {
            totals['other'] += amount;
        }
    });
    
    return totals;
}

// Calculate monthly totals
function calculateMonthlyTotals(expenses) {
    const monthlyData = {};
    
    expenses.forEach(expense => {
        const date = new Date(expense.date);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        const monthLabel = date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
        const amount = parseFloat(expense.amount) || 0;
        
        if (!monthlyData[monthKey]) {
            monthlyData[monthKey] = {
                label: monthLabel,
                total: 0
            };
        }
        monthlyData[monthKey].total += amount;
    });
    
    // Sort by month key and return arrays
    const sortedKeys = Object.keys(monthlyData).sort();
    const labels = sortedKeys.map(key => monthlyData[key].label);
    const totals = sortedKeys.map(key => monthlyData[key].total);
    
    return { labels, totals };
}

// Update Pie Chart
function updatePieChart(expenses) {
    const categoryTotals = calculateCategoryTotals(expenses);
    
    const labels = [];
    const data = [];
    const colors = [
        'rgba(255, 99, 132, 0.6)',  // Food
        'rgba(54, 162, 235, 0.6)',  // Fuel
        'rgba(255, 206, 86, 0.6)',  // Leisure
        'rgba(13, 61, 61, 0.6)',  // Taxes
        'rgba(153, 102, 255, 0.6)', // Daily Life
        'rgba(41, 205, 41, 0.6)'   // Other
    ];
    
    // Define category order to match colors
    const categoryOrder = ['Food', 'Fuel', 'Leisure', 'Taxes', 'Daily Life', 'other'];
    const backgroundColor = [];
    
    categoryOrder.forEach((category, index) => {
        if (categoryTotals[category] > 0) {
            labels.push(category);
            data.push(categoryTotals[category]);
            backgroundColor.push(colors[index]);
        }
    });
    
    const ctx = document.getElementById('pieChart').getContext('2d');
    
    if (pieChart) {
        pieChart.destroy();
    }
    
    if (labels.length === 0) {
        // Show empty state
        pieChart = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: ['No Data'],
                datasets: [{
                    data: [1],
                    backgroundColor: ['rgba(200, 200, 200, 0.6)']
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'top'
                    },
                    tooltip: {
                        enabled: false
                    }
                }
            }
        });
    } else {
        pieChart = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: backgroundColor
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'top'
                    }
                }
            }
        });
    }
}

// Update Bar Chart
function updateBarChart(expenses) {
    const monthlyData = calculateMonthlyTotals(expenses);
    
    const ctx = document.getElementById('barChart').getContext('2d');
    
    if (barChart) {
        barChart.destroy();
    }
    
    if (monthlyData.labels.length === 0) {
        // Show empty state
        barChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['No Data'],
                datasets: [{
                    label: 'Monthly Expenses',
                    data: [0],
                    backgroundColor: 'rgba(200, 200, 200, 0.6)'
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
    } else {
        barChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: monthlyData.labels,
                datasets: [{
                    label: 'Monthly Expenses ($)',
                    data: monthlyData.totals,
                    backgroundColor: 'rgba(75, 192, 192, 0.6)',
                    borderColor: 'rgba(75, 192, 192, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return '$' + value.toFixed(2);
                            }
                        }
                    }
                },
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return '$' + context.parsed.y.toFixed(2);
                            }
                        }
                    }
                }
            }
        });
    }
}

// Apply filters and update charts
function applyFilters() {
    const allExpenses = getLastExpenses();
    const filteredExpenses = filterExpenses(allExpenses);
    
    updatePieChart(filteredExpenses);
    updateBarChart(filteredExpenses);
}

// Reset filters
function resetFilters() {
    filterStartDate.value = '';
    filterEndDate.value = '';
    filterCategory.selectedIndex = 0;
    applyFilters();
}

// Export to PDF
function exportToPDF() {
    const expenses = getLastExpenses();
    const filteredExpenses = filterExpenses(expenses);
    
    if (filteredExpenses.length === 0) {
        alert('No expenses to export.');
        return;
    }
    
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    // Title
    doc.setFontSize(18);
    doc.text('Expense Report', 14, 20);
    
    // Summary statistics
    doc.setFontSize(12);
    let yPos = 30;
    doc.text(`Total Expenses: ${filteredExpenses.length}`, 14, yPos);
    yPos += 7;
    
    const totalAmount = filteredExpenses.reduce((sum, exp) => sum + (parseFloat(exp.amount) || 0), 0);
    doc.text(`Total Amount: $${totalAmount.toFixed(2)}`, 14, yPos);
    yPos += 10;
    
    // Table headers
    doc.setFontSize(10);
    doc.text('Category', 14, yPos);
    doc.text('Description', 50, yPos);
    doc.text('Amount', 120, yPos);
    doc.text('Date', 150, yPos);
    yPos += 7;
    
    // Draw line
    doc.line(14, yPos - 2, 190, yPos - 2);
    yPos += 5;
    
    // Table data
    filteredExpenses.forEach(expense => {
        if (yPos > 280) {
            doc.addPage();
            yPos = 20;
        }
        
        doc.text(expense.category || '', 14, yPos);
        doc.text((expense.description || '').substring(0, 30), 50, yPos);
        doc.text(`$${parseFloat(expense.amount || 0).toFixed(2)}`, 120, yPos);
        doc.text(expense.date || '', 150, yPos);
        yPos += 7;
    });
    
    // Save PDF
    doc.save('expense-report.pdf');
}

// Export to CSV
function exportToCSV() {
    const expenses = getLastExpenses();
    const filteredExpenses = filterExpenses(expenses);
    
    if (filteredExpenses.length === 0) {
        alert('No expenses to export.');
        return;
    }
    
    // CSV headers
    let csv = 'Category,Description,Amount,Date\n';
    
    // CSV data
    filteredExpenses.forEach(expense => {
        const category = (expense.category || '').replace(/,/g, ';');
        const description = (expense.description || '').replace(/,/g, ';').replace(/\n/g, ' ');
        const amount = expense.amount || '0';
        const date = expense.date || '';
        csv += `${category},"${description}",${amount},${date}\n`;
    });
    
    // Create blob and download
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', 'expenses.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// Set max date to today for date inputs
function setMaxDate() {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const todayFormatted = `${yyyy}-${mm}-${dd}`;
    
    filterStartDate.setAttribute('max', todayFormatted);
    filterEndDate.setAttribute('max', todayFormatted);
}

// Initialize on page load
setMaxDate();
applyFilters();

}

// Start initialization - load libraries first, then initialize content
initializeGraphs();

}
