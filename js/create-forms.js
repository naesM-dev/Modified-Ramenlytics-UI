// =====================================================================
// create-forms.js — logic specific to create-forms.html
// =====================================================================

function updateAdminTab() {
    const tab = document.querySelector('input[name="adminTab"]:checked')?.value;
    document.getElementById('salesRecordForm').style.display = tab === 'sales' ? 'block' : 'none';
    document.getElementById('accountForm').style.display = tab === 'account' ? 'block' : 'none';
    document.getElementById('ingredientForm').style.display = tab === 'ingredient' ? 'block' : 'none';

    if (tab === 'sales') {
        loadSalesRecordForm();
    }
}

async function loadSalesRecordForm() {
    const container = document.getElementById('salesFormContent');
    try {
        const response = await fetch('/api/dashboard/today-sales-record');
        const result = await response.json();

        if (result.success && result.data) {
            buildSalesForm(result.data, true);
        } else {
            buildSalesForm(null, false);
        }
    } catch (error) {
        console.error('Error loading sales record:', error);
        container.innerHTML = '<div class="alert alert-danger">Failed to load sales record</div>';
    }
}

function buildSalesForm(data, isEditing) {
    const container = document.getElementById('salesFormContent');
    const formHtml = `
        <form id="salesForm">
            <div class="row g-3">
                <div class="col-md-6">
                    <h6 class="text-muted mb-3">Direct Entry</h6>
                    <div class="mb-3">
                        <label class="form-label">Net Sales:</label>
                        <input type="number" class="form-control sales-input" id="net_sales" value="${data?.net_sales || 0}" onchange="calculateSalesFields()">
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Total Manual Sales:</label>
                        <input type="number" class="form-control sales-input" id="total_manual_sales" value="${data?.total_manual_sales || 0}" onchange="calculateSalesFields()">
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Total Cash:</label>
                        <input type="number" class="form-control" id="total_cash" value="${data?.total_cash || 0}" onchange="calculateSalesFields()">
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Total GCash:</label>
                        <input type="number" class="form-control" id="total_gcash" value="${data?.total_gcash || 0}" onchange="calculateSalesFields()">
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Total QRPH:</label>
                        <input type="number" class="form-control" id="total_qrph" value="${data?.total_qrph || 0}" onchange="calculateSalesFields()">
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Total Remittance:</label>
                        <input type="number" class="form-control" id="total_remittance" value="${data?.total_remittance || 0}" onchange="calculateSalesFields()">
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Daily Expenses:</label>
                        <input type="number" class="form-control sales-input" id="daily_expenses" value="${data?.daily_expenses || 0}" onchange="calculateSalesFields()">
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Other Expenses:</label>
                        <input type="number" class="form-control sales-input" id="other_expenses" value="${data?.other_expenses || 0}" onchange="calculateSalesFields()">
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Payroll:</label>
                        <input type="number" class="form-control sales-input" id="payroll" value="${data?.payroll || 0}" onchange="calculateSalesFields()">
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Utility Expenses:</label>
                        <input type="number" class="form-control sales-input" id="utility_expenses" value="${data?.utility_expenses || 0}" onchange="calculateSalesFields()">
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Beg Petty:</label>
                        <input type="number" class="form-control sales-input" id="beg_petty" value="${data?.beg_petty || 0}" onchange="calculateSalesFields()">
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Cash Over:</label>
                        <input type="number" class="form-control sales-input" id="cash_over" value="${data?.cash_over || 0}" onchange="calculateSalesFields()">
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Cash Short:</label>
                        <input type="number" class="form-control sales-input" id="cash_short" value="${data?.cash_short || 0}" onchange="calculateSalesFields()">
                    </div>
                </div>

                <div class="col-md-6">
                    <h6 class="text-muted mb-3">Auto-Calculated</h6>
                    <div class="mb-3">
                        <label class="form-label">Total Discounts:</label>
                        <input type="number" class="form-control" id="total_discounts" value="${data?.total_discounts || 0}" readonly>
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Total Taxes:</label>
                        <input type="number" class="form-control" id="total_taxes" value="${data?.total_taxes || 0}" readonly>
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Total Expenses:</label>
                        <input type="number" class="form-control" id="total_expenses" value="${data?.total_expenses || 0}" readonly>
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Net Result:</label>
                        <input type="number" class="form-control" id="net" value="${data?.net || 0}" readonly>
                    </div>
                </div>
            </div>
            <div class="mt-4">
                <button type="button" class="btn btn-success w-100" onclick="saveSalesRecord()">
                    ${isEditing ? 'Update' : 'Create'} Sales Record
                </button>
            </div>
        </form>
    `;
    container.innerHTML = formHtml;
}

function calculateSalesFields() {
    const net_sales = parseInt(document.getElementById('net_sales').value) || 0;
    const total_manual_sales = parseInt(document.getElementById('total_manual_sales').value) || 0;
    const daily_expenses = parseInt(document.getElementById('daily_expenses').value) || 0;
    const other_expenses = parseInt(document.getElementById('other_expenses').value) || 0;
    const payroll = parseInt(document.getElementById('payroll').value) || 0;
    const utility_expenses = parseInt(document.getElementById('utility_expenses').value) || 0;
    const beg_petty = parseInt(document.getElementById('beg_petty').value) || 0;
    const cash_over = parseInt(document.getElementById('cash_over').value) || 0;
    const cash_short = parseInt(document.getElementById('cash_short').value) || 0;

    const total_discounts = parseInt(document.getElementById('total_discounts').value) || 0;

    const total_expenses = daily_expenses + other_expenses + payroll + utility_expenses;
    const net = net_sales + total_manual_sales - total_discounts - total_expenses + cash_over - cash_short + beg_petty;

    document.getElementById('total_expenses').value = total_expenses;
    document.getElementById('net').value = net;
}

async function saveSalesRecord() {
    const formData = {
        net_sales: parseInt(document.getElementById('net_sales').value) || 0,
        total_manual_sales: parseInt(document.getElementById('total_manual_sales').value) || 0,
        total_discounts: parseInt(document.getElementById('total_discounts').value) || 0,
        total_taxes: parseInt(document.getElementById('total_taxes').value) || 0,
        total_cash: parseInt(document.getElementById('total_cash').value) || 0,
        total_gcash: parseInt(document.getElementById('total_gcash').value) || 0,
        total_qrph: parseInt(document.getElementById('total_qrph').value) || 0,
        total_remittance: parseInt(document.getElementById('total_remittance').value) || 0,
        daily_expenses: parseInt(document.getElementById('daily_expenses').value) || 0,
        other_expenses: parseInt(document.getElementById('other_expenses').value) || 0,
        payroll: parseInt(document.getElementById('payroll').value) || 0,
        utility_expenses: parseInt(document.getElementById('utility_expenses').value) || 0,
        total_expenses: parseInt(document.getElementById('total_expenses').value) || 0,
        beg_petty: parseInt(document.getElementById('beg_petty').value) || 0,
        cash_over: parseInt(document.getElementById('cash_over').value) || 0,
        cash_short: parseInt(document.getElementById('cash_short').value) || 0,
        net: parseInt(document.getElementById('net').value) || 0
    };

    try {
        const response = await fetch('/api/dashboard/today-sales-record', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });

        const result = await response.json();
        if (result.success) {
            alert('Sales record saved successfully!');
            loadSalesRecordForm();
        } else {
            alert('Error: ' + result.message);
        }
    } catch (error) {
        console.error('Error saving sales record:', error);
        alert('Failed to save sales record');
    }
}

async function createRecord(recordType) {
    let formData = {};

    if (recordType === 'account') {
        formData = {
            account_name: document.getElementById('accountName').value,
            passcode: document.getElementById('accountPassword').value,
            account_type: document.getElementById('accountType').value
        };
    }

    try {
        const response = await fetch(`/api/admin/${recordType}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });

        const result = await response.json();
        if (result.success) {
            alert(`${recordType.charAt(0).toUpperCase() + recordType.slice(1)} created successfully!`);
            if (recordType === 'account') {
                document.getElementById('accountName').value = '';
                document.getElementById('accountPassword').value = '';
            }
        } else {
            alert("Error creating record: " + result.message);
        }
    } catch (error) {
        console.error("Error creating record:", error);
        alert("Failed to create record");
    }
}

async function createIngredient() {
    const name = document.getElementById('ingredientName').value.trim();
    const measurement = document.getElementById('ingredientMeasurement').value;

    if (!name) {
        alert("Please enter ingredient name");
        return;
    }
    if (!measurement) {
        alert("Please select measurement unit");
        return;
    }

    try {
        const response = await fetch('/api/admin/ingredient', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                ingredient_name: name,
                measurement: measurement,
                stock_amount: 0
            })
        });

        const result = await response.json();
        if (result.success) {
            alert("Ingredient added successfully!");
            document.getElementById('ingredientName').value = '';
            document.getElementById('ingredientMeasurement').value = '';
        } else {
            alert("Error: " + (result.message || "Failed to add ingredient"));
        }
    } catch (error) {
        console.error("Error adding ingredient:", error);
        alert("Failed to add ingredient");
    }
}

window.addEventListener('load', async () => {
    await loadLayout();
    loadSalesRecordForm(); // "Today's Sales" tab is selected by default
});
