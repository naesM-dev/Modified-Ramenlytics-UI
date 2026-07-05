// =====================================================================
// overview.js — logic specific to overview.html
// =====================================================================

async function loadTodayMetrics() {
    try {
        const response = await fetch('/api/dashboard/today-metrics');
        const data = await response.json();

        if (data.success) {
            document.getElementById('today-sales').innerHTML = '₱' + (data.sales || 0).toLocaleString('en-PH', { maximumFractionDigits: 0 });
            document.getElementById('today-expenses').innerHTML = '₱' + (data.expenses || 0).toLocaleString('en-PH', { maximumFractionDigits: 0 });
            document.getElementById('today-profit').innerHTML = '₱' + (data.profit || 0).toLocaleString('en-PH', { maximumFractionDigits: 0 });
            document.getElementById('today-orders').innerHTML = (data.order_count || 0).toString();

            const profitEl = document.getElementById('today-profit').parentElement;
            profitEl.style.background = data.profit < 0 ? 'rgba(239, 68, 68, 0.05)' : 'rgba(34, 197, 94, 0.05)';
        } else {
            document.getElementById('today-sales').innerHTML = 'No data';
            document.getElementById('today-expenses').innerHTML = 'No data';
            document.getElementById('today-profit').innerHTML = 'No data';
            document.getElementById('today-orders').innerHTML = 'No data';
        }
    } catch (error) {
        console.error('Error loading today metrics:', error);
        document.getElementById('today-sales').innerHTML = 'Error';
        document.getElementById('today-expenses').innerHTML = 'Error';
        document.getElementById('today-profit').innerHTML = 'Error';
        document.getElementById('today-orders').innerHTML = 'Error';
    }
}

async function loadTomorrowSales() {
    try {
        const response = await fetch('/api/dashboard/tomorrow-sales');
        const data = await response.json();

        if (data.success && data.sales && data.expenses && data.profit) {
            document.getElementById('tomorrow-sales').innerHTML = '₱' + (data.sales || 0).toLocaleString('en-PH', { maximumFractionDigits: 0 });
            document.getElementById('tomorrow-expenses').innerHTML = '₱' + (data.expenses || 0).toLocaleString('en-PH', { maximumFractionDigits: 0 });
            document.getElementById('tomorrow-profit').innerHTML = '₱' + (data.profit || 0).toLocaleString('en-PH', { maximumFractionDigits: 0 });

            const profitEl = document.getElementById('tomorrow-profit').parentElement;
            profitEl.style.background = data.profit < 0 ? 'rgba(239, 68, 68, 0.05)' : 'rgba(34, 197, 94, 0.05)';
        } else {
            document.getElementById('tomorrow-sales').innerHTML = '⏳ Computing...';
            document.getElementById('tomorrow-expenses').innerHTML = '⏳ Computing...';
            document.getElementById('tomorrow-profit').innerHTML = '⏳ Computing...';
        }
    } catch (error) {
        console.error('Error loading tomorrow sales:', error);
        document.getElementById('tomorrow-sales').innerHTML = 'Error';
        document.getElementById('tomorrow-expenses').innerHTML = 'Error';
        document.getElementById('tomorrow-profit').innerHTML = 'Error';
    }
}

async function loadTomorrowDemand() {
    try {
        const response = await fetch('/api/dashboard/tomorrow-demand');
        const data = await response.json();

        if (data.success && data.prediction) {
            const prediction = Math.round(data.prediction);
            document.getElementById('tomorrow-demand').innerHTML = prediction + ' orders';

            if (data.confidence_lower && data.confidence_upper) {
                const confLower = Math.round(data.confidence_lower);
                const confUpper = Math.round(data.confidence_upper);
                document.getElementById('demand-confidence').innerHTML = `95% CI: ${confLower} - ${confUpper} orders`;
            }
        } else {
            document.getElementById('tomorrow-demand').innerHTML = '⏳ Computing...';
            document.getElementById('demand-confidence').innerHTML = 'Analytics model is processing';
        }
    } catch (error) {
        console.error('Error loading tomorrow demand:', error);
        document.getElementById('tomorrow-demand').innerHTML = 'Error';
        document.getElementById('demand-confidence').innerHTML = '';
    }
}

async function loadRestockAlerts() {
    try {
        const response = await fetch('/api/dashboard/restock-alerts');
        const data = await response.json();
        const container = document.getElementById('restockAlerts');

        if (data.success && data.ingredients && data.ingredients.length > 0) {
            let html = '<table class="table table-sm mb-0"><thead class="table-light"><tr><th style="font-size: 0.75rem;">Ingredient</th><th style="font-size: 0.75rem;">Stock</th><th style="font-size: 0.75rem;">Days Left</th></tr></thead><tbody>';

            data.ingredients.forEach(ing => {
                const daysClass = ing.days_until_reorder <= 2 ? 'text-danger fw-bold' : ing.days_until_reorder <= 4 ? 'text-warning' : '';
                html += `<tr>
                    <td><small>${ing.ingredient_name}</small></td>
                    <td><small>${ing.current_stock} units</small></td>
                    <td><small class="${daysClass}">${ing.days_until_reorder} days</small></td>
                </tr>`;
            });

            html += '</tbody></table>';
            container.innerHTML = html;
        } else if (data.success) {
            container.innerHTML = '<small class="text-muted text-center d-block py-4">✓ All ingredients well-stocked</small>';
        } else {
            container.innerHTML = '<small class="text-danger text-center d-block py-4">Error loading alerts</small>';
        }
    } catch (error) {
        console.error('Error loading restock alerts:', error);
        document.getElementById('restockAlerts').innerHTML = '<small class="text-danger text-center d-block py-4">Error loading alerts</small>';
    }
}

async function loadOverviewDashboard() {
    await Promise.all([
        loadTodayMetrics(),
        loadTomorrowSales(),
        loadTomorrowDemand(),
        loadRestockAlerts()
    ]);
}

window.addEventListener('load', async () => {
    await loadLayout();
    loadOverviewDashboard();
});
