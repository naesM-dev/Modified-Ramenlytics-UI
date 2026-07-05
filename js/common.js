// =====================================================================
// common.js
// Shared across every page: layout injection, theme, RBAC, session
// timer, logout, and helpers (low-stock alert, image preview) that are
// used from more than one page.
// =====================================================================

// --- LAYOUT INJECTION -------------------------------------------------
// Each page has empty <div id="sidebar-placeholder"></div> and
// <div id="header-placeholder"></div> containers. We fetch the shared
// partials and drop them in, then run page-agnostic setup.
async function loadLayout() {
    const [sidebarHtml, headerHtml] = await Promise.all([
        fetch('partials/sidebar.html').then(r => r.text()),
        fetch('partials/header.html').then(r => r.text())
    ]);

    document.getElementById('sidebar-placeholder').innerHTML = sidebarHtml;
    document.getElementById('header-placeholder').innerHTML = headerHtml;

    applyRolePermissions();
    highlightActiveNavLink();
    startSessionTimer();
}

// Loads the shared image-preview modal into pages that need it
// (only admin.html references #imageModal, but this stays reusable).
async function loadImageModal() {
    const html = await fetch('partials/image-modal.html').then(r => r.text());
    document.getElementById('image-modal-placeholder').innerHTML = html;
}

// --- CORE UI HELPERS ---------------------------------------------------
function toggleMobileSidebar() {
    document.getElementById('sidebar').classList.toggle('active');
}

function toggleTheme() {
    const theme = document.body.getAttribute('data-theme');
    document.body.setAttribute('data-theme', theme === 'dark' ? 'light' : 'dark');
}

// --- ROLE-BASED ACCESS CONTROL (RBAC) ----------------------------------
// Pages that each role is allowed to see. If the current page isn't in
// the list for the active role, the user is redirected to the first
// allowed page for that role (mirrors the original single-page
// behaviour, where staff/manager never saw restricted sections).
const ROLE_PAGE_ACCESS = {
    staff: ['inventory'],
    manager: ['overview', 'inventory', 'analytics'],
    admin: ['overview', 'inventory', 'analytics', 'admin', 'create-forms']
};

function getCurrentPageId() {
    return document.body.getAttribute('data-page') || '';
}

function getCurrentRole() {
    const params = new URLSearchParams(window.location.search);
    return (params.get('role') || sessionStorage.getItem('account_type') || 'Admin').toLowerCase();
}

function applyRolePermissions() {
    const role = getCurrentRole();
    sessionStorage.setItem('account_type', role);

    const roleLabelEl = document.getElementById('display-role');
    if (roleLabelEl) roleLabelEl.innerText = role.toUpperCase();

    const overviewLink = document.getElementById('link-overview');
    const intelLinks = document.getElementById('mgt-links');
    const adminLink = document.getElementById('admin-link');
    const createLink = document.getElementById('link-create');

    if (role === 'staff') {
        if (overviewLink) overviewLink.style.display = 'none';
        if (intelLinks) intelLinks.style.display = 'none';
        if (createLink) createLink.style.display = 'none';
        if (adminLink) adminLink.style.display = 'none';
    } else if (role === 'manager') {
        if (adminLink) adminLink.style.display = 'none';
        if (createLink) createLink.style.display = 'none';
    } else {
        if (adminLink) adminLink.style.display = 'flex';
        if (createLink) createLink.style.display = 'flex';
    }

    // Quick-nav buttons on overview.html mirror the sidebar's admin-only links.
    const qnavAdmin = document.getElementById('qnav-admin');
    const qnavCreate = document.getElementById('qnav-create');
    if (qnavAdmin) qnavAdmin.style.display = (role === 'admin') ? 'block' : 'none';
    if (qnavCreate) qnavCreate.style.display = (role === 'admin') ? 'block' : 'none';

    // Guard: redirect away from pages this role isn't allowed to see.
    const allowedPages = ROLE_PAGE_ACCESS[role] || ROLE_PAGE_ACCESS.admin;
    const currentPage = getCurrentPageId();
    if (currentPage && !allowedPages.includes(currentPage)) {
        window.location.href = `${allowedPages[0]}.html?role=${role}`;
    }
}

function highlightActiveNavLink() {
    const currentPage = getCurrentPageId();
    document.querySelectorAll('.nav a').forEach(a => {
        a.classList.toggle('active', a.getAttribute('data-page') === currentPage);
    });
}

// --- SESSION TIMER ------------------------------------------------------
function startSessionTimer() {
    let timeLeft = 1200;
    setInterval(() => {
        timeLeft--;
        if (timeLeft <= 0) window.location.href = "/login";
        const min = Math.floor(timeLeft / 60), sec = timeLeft % 60;
        const el = document.getElementById('timer-display');
        if (el) el.innerText = `${min}:${sec < 10 ? '0' : ''}${sec}`;
    }, 1000);
}

// --- AUTH & LOGOUT --------------------------------------------------------
function handleLogout() {
    if (confirm("Logout and return to Login page?")) {
        fetch('/api/auth/logout', { method: 'POST' }).then(() => {
            window.location.href = "/login";
        });
    }
}

// --- LOW STOCK ALERT (available from the header bell on every page) -------
async function showLowStockAlert() {
    try {
        const response = await fetch('/api/inventory/ingredients');
        const result = await response.json();
        if (!result.success) {
            alert("Unable to check stock levels right now.");
            return;
        }
        const ingredients = Object.entries(result)[0][1] || [];
        const lowItems = ingredients
            .filter(ing => {
                const measurement = (ing.measurement || 'units').toLowerCase();
                let criticalThreshold = 10;
                if (measurement.includes('pcs') || measurement.includes('piece')) criticalThreshold = 40;
                else if (measurement.includes('g') || measurement.includes('gram')) criticalThreshold = 500;
                else if (measurement.includes('ml') || measurement.includes('milliliter')) criticalThreshold = 300;
                else if (measurement.includes('kg') || measurement.includes('kilogram')) criticalThreshold = 5;
                return ing.stock_amount < criticalThreshold;
            })
            .map(ing => ing.ingredient_name);

        alert(lowItems.length > 0 ? "LOW STOCK:\n" + lowItems.join("\n") : "All stocks safe.");
    } catch (error) {
        console.error("Error checking low stock:", error);
        alert("Failed to check stock levels");
    }
}

// --- SHARED IMAGE PREVIEW (used by admin.html) -----------------------------
function previewImage(data, title, isBase64 = false) {
    const modal = new bootstrap.Modal(document.getElementById('imageModal'));
    const imageSrc = isBase64 ? 'data:image/jpeg;base64,' + data : data;
    document.getElementById('previewImage').src = imageSrc;
    document.getElementById('imageModalLabel').innerText = title + " Preview";
    modal.show();
}
