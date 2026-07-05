// =====================================================================
// analytics.js — logic specific to analytics.html
// =====================================================================

let itemDemandChart = null;
let salesForecastChart = null;
let customerDemandChart = null;
let ingredientStockChart = null;

async function initializeAnalytics() {
    try {
        const itemsResponse = await fetch('/api/inventory/items');
        const itemsData = await itemsResponse.json();
        if (itemsData.success && itemsData.items) {
            const itemSelect = document.getElementById('itemDemandSelect');
            itemSelect.innerHTML = '<option value="">-- Select Item --</option>';
            itemsData.items.forEach(item => {
                const option = document.createElement('option');
                option.value = item.item_id;
                option.textContent = item.item_name;
                itemSelect.appendChild(option);
            });
        }

        const ingredientsResponse = await fetch('/api/inventory/ingredients');
        const ingredientsData = await ingredientsResponse.json();
        if (ingredientsData.success && ingredientsData.ingredients) {
            const ingredientSelect = document.getElementById('ingredientStockSelect');
            ingredientSelect.innerHTML = '<option value="">-- Select Ingredient --</option>';
            ingredientsData.ingredients.forEach(ing => {
                const option = document.createElement('option');
                option.value = ing.ingredient_id;
                option.textContent = ing.ingredient_name;
                ingredientSelect.appendChild(option);
            });
        }

        updateSalesForecastChart();
        updateCustomerDemandChart();
    } catch (error) {
        console.error('Error initializing analytics:', error);
    }
}

async function updateItemDemandChart() {
    const itemId = document.getElementById('itemDemandSelect').value;
    if (!itemId) {
        if (itemDemandChart) {
            itemDemandChart.destroy();
            itemDemandChart = null;
        }
        return;
    }

    try {
        const response = await fetch(`/api/predictions/item-demand?item_id=${itemId}&days=30`);
        const result = await response.json();

        if (!result.success || result.error) {
            console.error('Error fetching item demand:', result.error);
            return;
        }

        const data = result.data;
        const ctx = document.getElementById('itemDemandChart').getContext('2d');

        if (itemDemandChart) {
            itemDemandChart.destroy();
        }

        itemDemandChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: data.predicted_dates || [],
                datasets: [{
                    label: 'Predicted Demand',
                    data: data.predictions || [],
                    borderColor: '#ef4444',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    tension: 0.3,
                    fill: true,
                    pointRadius: 3,
                    pointBackgroundColor: '#ef4444'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: true, position: 'top' } },
                scales: { y: { beginAtZero: true, ticks: { beginAtZero: true } } }
            }
        });
    } catch (error) {
        console.error('Error updating item demand chart:', error);
    }
}

async function updateSalesForecastChart() {
    try {
        const response = await fetch('/api/predictions/sales-forecast?days=30');
        const result = await response.json();

        const canvasContainer = document.getElementById('salesForecastChart').parentElement;

        if (!result.success || result.error) {
            canvasContainer.innerHTML = '<div style="display: flex; align-items: center; justify-content: center; height: 100%; flex-direction: column;"><span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span><small class="text-muted mt-3">Analytics model is computing predictions...</small></div>';
            if (salesForecastChart) {
                salesForecastChart.destroy();
                salesForecastChart = null;
            }
            return;
        }

        if (!canvasContainer.querySelector('canvas')) {
            canvasContainer.innerHTML = '<canvas id="salesForecastChart"></canvas>';
        }
        const data = Object.entries(result.data)[0][1] || {};
        const ctx = document.getElementById('salesForecastChart').getContext('2d');
        const predicted_dates = [];
        const predicted_sales = [];
        const predicted_expenses = [];
        const predicted_profit = [];
        for (const entry of data) {
            predicted_dates.push(entry.date);
            predicted_sales.push(entry.predicted_sales);
            predicted_expenses.push(entry.predicted_expenses);
            predicted_profit.push(entry.predicted_sales - entry.predicted_expenses);
        }

        if (salesForecastChart) {
            salesForecastChart.destroy();
        }

        salesForecastChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: predicted_dates || [],
                datasets: [
                    {
                        label: 'Predicted Sales',
                        data: predicted_sales || [],
                        borderColor: '#0ea5e9',
                        backgroundColor: 'rgba(14, 165, 233, 0.1)',
                        tension: 0.3,
                        fill: false,
                        pointRadius: 3,
                        pointBackgroundColor: '#0ea5e9'
                    },
                    {
                        label: 'Predicted Expenses',
                        data: predicted_expenses || [],
                        borderColor: '#f59e0b',
                        backgroundColor: 'rgba(245, 158, 11, 0.1)',
                        tension: 0.3,
                        fill: false,
                        pointRadius: 3,
                        pointBackgroundColor: '#f59e0b'
                    },
                    {
                        label: 'Predicted Profit',
                        data: predicted_profit || [],
                        borderColor: '#10b981',
                        backgroundColor: 'rgba(16, 185, 129, 0.1)',
                        tension: 0.3,
                        fill: false,
                        pointRadius: 3,
                        pointBackgroundColor: '#10b981'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: true, position: 'top' } },
                scales: { y: { beginAtZero: true, ticks: { beginAtZero: true } } }
            }
        });
    } catch (error) {
        console.error('Error updating sales forecast chart:', error);
        const canvasContainer = document.getElementById('salesForecastChart').parentElement;
        canvasContainer.innerHTML = '<div style="display: flex; align-items: center; justify-content: center; height: 100%; flex-direction: column;"><small class="text-danger">Error loading predictions</small></div>';
        if (salesForecastChart) {
            salesForecastChart.destroy();
            salesForecastChart = null;
        }
    }
}

async function updateCustomerDemandChart() {
    try {
        const response = await fetch('/api/predictions/customer-demand?days=30');
        const result = await response.json();

        const canvasContainer = document.getElementById('customerDemandChart').parentElement;

        if (!result.success || result.error) {
            canvasContainer.innerHTML = '<div style="display: flex; align-items: center; justify-content: center; height: 100%; flex-direction: column;"><span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span><small class="text-muted mt-3">Analytics model is computing predictions...</small></div>';
            if (customerDemandChart) {
                customerDemandChart.destroy();
                customerDemandChart = null;
            }
            return;
        }

        if (!canvasContainer.querySelector('canvas')) {
            canvasContainer.innerHTML = '<canvas id="customerDemandChart"></canvas>';
        }

        const data = result.data;
        const ctx = document.getElementById('customerDemandChart').getContext('2d');

        if (customerDemandChart) {
            customerDemandChart.destroy();
        }

        customerDemandChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: data.predicted_dates || [],
                datasets: [{
                    label: 'Predicted Orders/Day',
                    data: data.predictions || [],
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    tension: 0.3,
                    fill: true,
                    pointRadius: 3,
                    pointBackgroundColor: '#10b981'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: true, position: 'top' } },
                scales: { y: { beginAtZero: true, ticks: { beginAtZero: true } } }
            }
        });
    } catch (error) {
        console.error('Error updating customer demand chart:', error);
        const canvasContainer = document.getElementById('customerDemandChart').parentElement;
        canvasContainer.innerHTML = '<div style="display: flex; align-items: center; justify-content: center; height: 100%; flex-direction: column;"><small class="text-danger">Error loading predictions</small></div>';
        if (customerDemandChart) {
            customerDemandChart.destroy();
            customerDemandChart = null;
        }
    }
}

async function updateIngredientStockChart() {
    const ingredientId = document.getElementById('ingredientStockSelect').value;
    const canvasContainer = document.getElementById('ingredientStockChart').parentElement;

    if (!ingredientId) {
        if (ingredientStockChart) {
            ingredientStockChart.destroy();
            ingredientStockChart = null;
        }
        return;
    }

    try {
        const response = await fetch(`/api/predictions/ingredient-stock?ingredient_id=${ingredientId}&days=30`);
        const result = await response.json();

        if (!result.success || result.error) {
            canvasContainer.innerHTML = '<div style="display: flex; align-items: center; justify-content: center; height: 100%; flex-direction: column;"><span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span><small class="text-muted mt-3">Analytics model is computing predictions...</small></div>';
            if (ingredientStockChart) {
                ingredientStockChart.destroy();
                ingredientStockChart = null;
            }
            return;
        }

        if (!canvasContainer.querySelector('canvas')) {
            canvasContainer.innerHTML = '<canvas id="ingredientStockChart"></canvas>';
        }

        const data = result.data;
        const ctx = document.getElementById('ingredientStockChart').getContext('2d');

        if (ingredientStockChart) {
            ingredientStockChart.destroy();
        }

        const reorderPoint = data.reorder_point || 0;
        const reorderLineData = Array(data.predicted_dates?.length || 30).fill(reorderPoint);

        ingredientStockChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: data.predicted_dates || [],
                datasets: [
                    {
                        label: 'Predicted Stock',
                        data: data.predicted_stock || [],
                        borderColor: '#0ea5e9',
                        backgroundColor: 'rgba(14, 165, 233, 0.1)',
                        tension: 0.3,
                        fill: true,
                        pointRadius: 3,
                        pointBackgroundColor: '#0ea5e9'
                    },
                    {
                        label: 'Reorder Threshold',
                        data: reorderLineData,
                        borderColor: '#ef4444',
                        borderDash: [5, 5],
                        fill: false,
                        tension: 0,
                        pointRadius: 0,
                        pointBackgroundColor: 'transparent'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: true, position: 'top' } },
                scales: { y: { beginAtZero: true, ticks: { beginAtZero: true } } }
            }
        });

        const alertLevel = data.alert_level || 'info';
        let alertBadge = '<span class="badge bg-primary">Normal</span>';
        if (alertLevel === 'critical') {
            alertBadge = '<span class="badge bg-danger">Critical</span>';
        } else if (alertLevel === 'warning') {
            alertBadge = '<span class="badge bg-warning">Warning</span>';
        } else if (alertLevel === 'info') {
            alertBadge = '<span class="badge bg-info">Healthy</span>';
        }

        const daysUntilReorder = data.days_until_reorder || 'N/A';

        const infoHtml = `
            <div class="row g-3">
                <div class="col-md-4">
                    <small class="text-muted" style="display: block; margin-bottom: 4px;">Alert Level</small>
                    <div>${alertBadge}</div>
                </div>
                <div class="col-md-4">
                    <small class="text-muted" style="display: block; margin-bottom: 4px;">Days Until Reorder</small>
                    <strong>${daysUntilReorder} ${typeof daysUntilReorder === 'number' ? 'days' : ''}</strong>
                </div>
            </div>
        `;
        document.getElementById('ingredientStockInfo').innerHTML = infoHtml;
    } catch (error) {
        console.error('Error updating ingredient stock chart:', error);
        canvasContainer.innerHTML = '<div style="display: flex; align-items: center; justify-content: center; height: 100%; flex-direction: column;"><small class="text-danger">Error loading predictions</small></div>';
        if (ingredientStockChart) {
            ingredientStockChart.destroy();
            ingredientStockChart = null;
        }
    }
}

window.addEventListener('load', async () => {
    await loadLayout();
    initializeAnalytics();
});
