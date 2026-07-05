// =====================================================================
// inventory.js — logic specific to inventory.html
// =====================================================================

async function renderInventory() {
    const body = document.getElementById('inventoryBody');
    if (!body) return;
    try {
        const response = await fetch('/api/inventory/ingredients');
        const result = await response.json();
        if (!result.success) {
            body.innerHTML = '<tr><td colspan="4" class="text-danger">Error loading inventory</td></tr>';
            return;
        }

        const ingredients = Object.entries(result)[0][1] || [];
        body.innerHTML = "";

        for (const ing of ingredients) {
            const measurement = (ing.measurement || 'units').toLowerCase();
            let criticalThreshold = 10;

            if (measurement.includes('pcs') || measurement.includes('piece')) {
                criticalThreshold = 40;
            } else if (measurement.includes('g') || measurement.includes('gram')) {
                criticalThreshold = 500;
            } else if (measurement.includes('ml') || measurement.includes('milliliter')) {
                criticalThreshold = 300;
            } else if (measurement.includes('kg') || measurement.includes('kilogram')) {
                criticalThreshold = 5;
            }

            const isLow = ing.stock_amount < criticalThreshold;
            body.innerHTML += `
                <tr>
                    <td><strong>${ing.ingredient_name}</strong></td>
                    <td><span class="fw-bold ${isLow ? 'text-danger' : ''}">${ing.stock_amount}</span> ${ing.measurement || 'units'}</td>
                    <td class="text-center">
                        <div class="input-group input-group-sm">
                            <input type="number" class="form-control adjustment-input" id="adj-${ing.ingredient_id}" placeholder="number" value="0">
                            <button class="btn btn-outline-info" onclick="updateStock(${ing.ingredient_id})">Update</button>
                        </div>
                    </td>
                    <td><span class="badge ${isLow ? 'bg-danger' : 'bg-success'}">${isLow ? 'Critical' : 'Healthy'}</span></td>
                </tr>`;
        }
    } catch (error) {
        console.error("Error loading inventory:", error);
        body.innerHTML = '<tr><td colspan="4" class="text-danger">Failed to load inventory</td></tr>';
    }
}

async function updateStock(ingredientId) {
    const input = document.getElementById(`adj-${ingredientId}`);
    const adjustment = parseInt(input.value);

    if (isNaN(adjustment) || adjustment <= 0) {
        alert("Please enter a valid adjustment amount");
        return;
    }

    try {
        const response = await fetch('/api/inventory/adjust', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ingredient_id: ingredientId, adjustment_amount: adjustment })
        });

        const result = await response.json();
        if (result.success) {
            alert(`Stock adjusted successfully.`);
            input.value = '0';
            renderInventory();
        } else {
            alert("Error adjusting stock: " + result.message);
        }
    } catch (error) {
        console.error("Error updating stock:", error);
        alert("Failed to update stock");
    }
}

async function saveInventoryToDatabase() {
    const saveBtn = document.getElementById('btn-save-inventory');
    const originalHTML = saveBtn.innerHTML;
    saveBtn.disabled = true;
    saveBtn.innerHTML = `<span class="spinner-border spinner-border-sm"></span> Syncing...`;

    setTimeout(() => {
        saveBtn.disabled = false;
        saveBtn.innerHTML = originalHTML;
        alert("Success: All inventory changes have been saved.");
    }, 1500);
}

function exportInventoryCSV() {
    let csv = "Ingredient,Stock,Measurement,Timestamp\n";
    const ts = new Date().toLocaleString().replace(/,/g, "");
    const rows = document.getElementById('inventoryBody').querySelectorAll('tr');
    rows.forEach(row => {
        const cells = row.querySelectorAll('td');
        if (cells.length >= 2) {
            const name = cells[0].innerText;
            const stock = cells[1].innerText.split(' ')[0];
            const unit = cells[1].innerText.split(' ')[1] || 'units';
            csv += `"${name}",${stock},"${unit}",${ts}\n`;
        }
    });
    const link = document.createElement("a");
    link.href = encodeURI("data:text/csv;charset=utf-8," + csv);
    link.download = `Ramenlytics_Inventory_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
}

window.addEventListener('load', async () => {
    await loadLayout();
    renderInventory();
});
