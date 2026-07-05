// =====================================================================
// admin.js — logic specific to admin.html (Database View / CRUD panel)
// =====================================================================

let currentTableName = "";
let currentTableData = [];
let filteredTableData = [];
let editingRowId = null;
let currentPage = 0;
const rowsPerPage = 25;
let selectedSearchFields = [];

const allSearchableFields = {
    'ordering': ['order_id', 'order_date', 'discount_type'],
    'ordering_personal': ['order_id', 'customer_email', 'customer_name', 'customer_phone'],
    'order_contains_items': ['order_id', 'item_id', 'item_name'],
    'account': ['account_id', 'account_name'],
    'item': ['item_id', 'item_name'],
    'sales_expenses_report': ['date'],
    'ingredient': ['ingredient_name'],
    'account_log': ['account_id', 'account_name', 'datetime_in'],
    'ingredient_stock_log': ['ingredient_id', 'ingredient_name', 'date']
};

const fieldOrder = {
    "ordering": ["order_id", "order_date", "notes", "subtotal_cost", "tax_cost", "total_cost", "discount_type", "payment_method", "amount_tendered", "change_given"],
    "ordering_personal": ["order_id", "customer_name", "customer_email", "customer_phone", "discount_image", "payment_image"],
    "order_contains_items": ["order_id", "item_id", "item_name", "cost", "amount"],
    "sales_expenses_report": ["date", "net_sales", "total_discounts", "total_taxes", "total_manual_sales", "total_cash", "total_gcash", "total_qrph", "total_remittance", "daily_expenses", "other_expenses", "payroll", "utility_expenses", "total_expenses", "beg_petty", "cash_over", "cash_short", "net"],
    "account": ["account_id", "account_name", "account_type"],
    "item": ["item_id", "item_name", "cost", "menu_image"],
    "ingredient_stock_log": ["ingredient_id", "ingredient_name", 'date', "stock_change"],
    "account_log": ["account_id", "account_name", "datetime_in"]
};

async function loadTableData(tableName) {
    if (!tableName) {
        document.getElementById('tableContainer').style.display = 'none';
        document.getElementById('searchContainer').style.display = 'none';
        return;
    }

    try {
        const response = await fetch(`/api/admin/${tableName}`);
        const result = await response.json();

        if (!result.success) {
            alert("Error loading table: " + result.message);
            return;
        }

        currentTableName = tableName;
        currentTableData = result.data || [];
        filteredTableData = currentTableData;
        currentPage = 0;
        document.getElementById('tableSearchInput').value = '';

        initializeFieldSelector(tableName);

        renderAdminTableWithPagination(filteredTableData, tableName);
        document.getElementById('tableContainer').style.display = 'block';
        document.getElementById('searchContainer').style.display = 'block';
    } catch (error) {
        console.error("Error loading table:", error);
        alert("Failed to load table data");
    }
}

function initializeFieldSelector(tableName) {
    const fieldSelector = document.getElementById('fieldSelector');
    const fields = allSearchableFields[tableName] || Object.keys(currentTableData[0] || {});

    selectedSearchFields = fields;

    fieldSelector.innerHTML = '<option value="all">All Fields</option>';
    fields.forEach(field => {
        const option = document.createElement('option');
        option.value = field;
        option.textContent = field.replace(/_/g, ' ').toUpperCase();
        option.selected = true;
        fieldSelector.appendChild(option);
    });
}

function onSearchFieldChange() {
    const fieldSelector = document.getElementById('fieldSelector');
    const selectedOptions = Array.from(fieldSelector.selectedOptions);

    if (selectedOptions.some(opt => opt.value === 'all')) {
        selectedSearchFields = allSearchableFields[currentTableName] || Object.keys(currentTableData[0] || {});
    } else {
        selectedSearchFields = selectedOptions.map(opt => opt.value);
    }

    filterTableData(document.getElementById('tableSearchInput').value);
}

function filterTableData(searchText) {
    currentPage = 0;

    if (!searchText.trim()) {
        filteredTableData = currentTableData;
    } else {
        const searchLower = searchText.toLowerCase();
        const fields = selectedSearchFields.length > 0 ? selectedSearchFields : (allSearchableFields[currentTableName] || Object.keys(currentTableData[0] || {}));

        filteredTableData = currentTableData.filter(row => {
            return fields.some(field => {
                const value = row[field];
                return value && String(value).toLowerCase().includes(searchLower);
            });
        });
    }

    renderAdminTableWithPagination(filteredTableData, currentTableName);
}

function renderAdminTableWithPagination(data, tableName) {
    const thead = document.getElementById('tableHead');
    const tbody = document.getElementById('tableBody');
    thead.innerHTML = "";
    tbody.innerHTML = "";

    if (data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="10" class="text-center text-muted">No records found</td></tr>';
        updatePaginationControls(data.length);
        document.getElementById('exportTableBtn').style.display = 'none';
        return;
    }

    const columns = fieldOrder[tableName] || Object.keys(data[0]);
    const headers = Object.entries(data)[0][1];
    let headerHTML = '<tr>';
    columns.forEach(col => {
        if (col in headers) {
            headerHTML += `<th>${col}</th>`;
        }
    });
    headerHTML += '<th>Actions</th></tr>';
    thead.innerHTML = headerHTML;

    const startIdx = currentPage * rowsPerPage;
    const endIdx = startIdx + rowsPerPage;
    const paginatedData = data.slice(startIdx, endIdx);

    paginatedData.forEach((row, displayIdx) => {
        const actualIdx = startIdx + displayIdx;
        let rowHTML = `<tr id="row-${actualIdx}">`;
        columns.forEach(col => {
            const value = row[col];
            let cellContent = value;
            if (col === 'order_date' || col === 'date' && value) {
                cellContent = new Date(value).toDateString();
            } else if (col === 'datetime_in' && value) {
                cellContent = new Date(value).toLocaleString();
            }
            if ((col === 'discount_image' || col === 'payment_image' || col === 'menu_image') && value) {
                cellContent = `<button class="btn btn-sm btn-info" onclick="previewImage('${value}', '${col}', true)">View Image</button>`;
            } else if (typeof value === 'object' && value !== null && value.type?.includes('image')) {
                cellContent = `<button class="btn btn-sm btn-info" onclick="previewImage('${value}', '${col}')">View Image</button>`;
            } else if (typeof value === 'string' && value.length > 50) {
                cellContent = value.substring(0, 50) + '...';
            }

            rowHTML += `<td><span class="cell-value">${cellContent}</span></td>`;
        });
        if (tableName === 'account_log' || tableName === 'ingredient_stock_log') {
            rowHTML += `<td>N/A</td></tr>`;
        } else {
            rowHTML += `<td><button class="btn btn-sm btn-warning" onclick="editRow(${actualIdx}, '${tableName}')">Edit</button> <button class="btn btn-sm btn-danger" onclick="deleteRow(${actualIdx}, '${tableName}')">Delete</button></td></tr>`;
        }
        tbody.innerHTML += rowHTML;
    });

    updatePaginationControls(data.length);
    document.getElementById('exportTableBtn').style.display = 'block';
}

function updatePaginationControls(totalRows) {
    const totalPages = Math.ceil(totalRows / rowsPerPage);
    const prevBtn = document.getElementById('prevPageBtn');
    const nextBtn = document.getElementById('nextPageBtn');
    const pageIndicator = document.getElementById('pageIndicator');

    prevBtn.disabled = currentPage === 0;
    nextBtn.disabled = currentPage >= totalPages - 1 || totalRows === 0;
    pageIndicator.textContent = `Page ${totalRows === 0 ? 0 : currentPage + 1} of ${Math.max(1, totalPages)}`;
}

function goToPreviousPage() {
    if (currentPage > 0) {
        currentPage--;
        renderAdminTableWithPagination(filteredTableData, currentTableName);
    }
}

function goToNextPage() {
    const totalPages = Math.ceil(filteredTableData.length / rowsPerPage);
    if (currentPage < totalPages - 1) {
        currentPage++;
        renderAdminTableWithPagination(filteredTableData, currentTableName);
    }
}

async function editRow(rowIdx, tableName) {
    if (editingRowId !== null) {
        alert("Please save or cancel current edit first");
        return;
    }

    const row = document.getElementById(`row-${rowIdx}`);
    const data = filteredTableData[rowIdx];
    const columns = fieldOrder[tableName] || Object.keys(data);

    editingRowId = rowIdx;
    let editHTML = `<tr id="row-${rowIdx}">`;

    columns.forEach((col) => {
        const value = data[col];
        const disabledFields = ['order_id', 'account_id', 'item_id', 'datetime_in', 'date', 'order_date', 'net_sales', 'total_expenses', 'net', 'change_given', 'tax_cost', 'total_cost', 'cost'];
        let disabled = (col === 'order_id' || col === 'account_id' || col === 'item_id') ? 'disabled' : '';
        if (disabledFields.includes(col)) {
            disabled = 'disabled';
        }

        if (col === 'discount_image' || col === 'payment_image' || col === 'menu_image') {
            editHTML += `<td><input type="file" class="form-control form-control-sm edit-input" data-col="${col}"></td>`;
            return;
        }
        editHTML += `<td><input type="text" class="form-control form-control-sm edit-input" data-col="${col}" value="${value || ''}" ${disabled}></td>`;
    });

    editHTML += `<td><button class="btn btn-sm btn-success" onclick="saveRow(${rowIdx}, '${tableName}')">Save</button> <button class="btn btn-sm btn-secondary" onclick="cancelEdit(${rowIdx})">Cancel</button></td></tr>`;

    row.outerHTML = editHTML;
}

async function saveRow(rowIdx, tableName) {
    const row = document.getElementById(`row-${rowIdx}`);
    const inputs = row.querySelectorAll('.edit-input');
    const formData = new FormData();

    inputs.forEach(input => {
        if (input.type === 'file') {
            const file = input.files[0];
            if (file) {
                formData.append(input.dataset.col, file);
            }
        } else {
            formData.append(input.dataset.col, input.value);
        }
    });

    const primaryKey = Object.keys(filteredTableData[rowIdx])[0];
    const recordId = filteredTableData[rowIdx][primaryKey];
    try {
        const response = await fetch(`/api/admin/${tableName}/${recordId}`, {
            method: 'PUT',
            body: formData
        });

        const result = await response.json();
        if (result.success) {
            loadTableData(tableName);
            editingRowId = null;
            alert("Record updated successfully");
        } else {
            alert("Error updating record: " + result.message);
        }
    } catch (error) {
        console.error("Error saving row:", error);
        alert("Failed to save record");
    }
}

function cancelEdit(rowIdx) {
    editingRowId = null;
    renderAdminTableWithPagination(filteredTableData, currentTableName);
}

async function deleteRow(rowIdx, tableName) {
    if (!confirm("Are you sure you want to delete this record?")) return;

    const primaryKey = fieldOrder[tableName][0];
    const recordId = filteredTableData[rowIdx][primaryKey];

    try {
        const response = await fetch(`/api/admin/${tableName}/${recordId}?confirm=true`, {
            method: 'DELETE'
        });

        const result = await response.json();
        if (result.success) {
            alert("Record deleted successfully");
            loadTableData(tableName);
        } else {
            alert("Error deleting record: " + result.message);
        }
    } catch (error) {
        console.error("Error deleting row:", error);
        alert("Failed to delete record");
    }
}

function exportAdminTableCSV() {
    if (!currentTableName || filteredTableData.length === 0) {
        alert("No data to export");
        return;
    }

    const columns = fieldOrder[currentTableName] || Object.keys(filteredTableData[0]);

    let csv = columns.map(col => `"${col.replace(/"/g, '""')}"`).join(',') + '\n';

    filteredTableData.forEach(row => {
        let rowValues = columns.map(col => {
            let value = row[col];

            if ((col === 'discount_image' || col === 'payment_image' || col === 'menu_image') && value) {
                return '"[BLOB]"';
            }

            if ((col === 'order_date' || col === 'date') && value) {
                return `"${new Date(value).toDateString()}"`;
            }

            if (col === 'datetime_in' && value) {
                return `"${new Date(value).toLocaleString()}"`;
            }

            if (value === null || value === undefined) {
                return '""';
            }

            const escaped = String(value).replace(/"/g, '""');
            return `"${escaped}"`;
        }).join(',');

        csv += rowValues + '\n';
    });

    const link = document.createElement("a");
    link.href = encodeURI("data:text/csv;charset=utf-8," + csv);
    link.download = `${currentTableName}_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
}

window.addEventListener('load', async () => {
    await loadLayout();
    await loadImageModal();
});
