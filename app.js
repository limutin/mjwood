// ============================================
// MJ WOOD - AUTHENTICATION SYSTEM
// ============================================

const auth = {
    isAuthenticated: () => localStorage.getItem('mjwood_auth') === 'true',

    login: (email, password) => {
        const VALID_EMAIL = 'mjwood@gmail.com';
        const VALID_PASS = 'mjwood2026';

        if (email === VALID_EMAIL && password === VALID_PASS) {
            localStorage.setItem('mjwood_auth', 'true');
            return true;
        }
        return false;
    },

    logout: () => {
        localStorage.removeItem('mjwood_auth');
        window.location.reload();
    }
};

// Check Auth on execution
(function initAuth() {
    const loginScreen = document.getElementById('login-screen');
    const mainContainer = document.querySelector('.container');
    const loginForm = document.getElementById('login-form');
    const loginError = document.getElementById('login-error');

    if (auth.isAuthenticated()) {
        if (loginScreen) loginScreen.style.display = 'none';
        if (mainContainer) mainContainer.style.display = 'block';
    } else {
        if (loginScreen) loginScreen.style.display = 'flex';
        if (mainContainer) mainContainer.style.display = 'none';
    }

    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const email = document.getElementById('login-email').value;
            const password = document.getElementById('login-password').value;

            if (auth.login(email, password)) {
                if (loginScreen) loginScreen.style.opacity = '0';
                setTimeout(() => {
                    if (loginScreen) loginScreen.style.display = 'none';
                    if (mainContainer) mainContainer.style.display = 'block';
                    // Trigger data load
                    if (typeof loadPOSPage === 'function') loadPOSPage();
                }, 500);
            } else {
                if (loginError) {
                    loginError.style.display = 'block';
                    loginError.textContent = 'Invalid email or password. Please try again.';
                }
            }
        });
    }

    // Logout button handler
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (confirm('Are you sure you want to logout?')) {
                auth.logout();
            }
        });
    }
})();

// ============================================
// MJ WOOD - POS & INVENTORY SYSTEM
// ============================================

// Utility Functions
const utils = {
    // Convert fraction string to decimal
    fractionToDecimal: (fraction) => {
        if (!fraction) return 0;
        const str = fraction.toString().trim();
        if (str.includes('/')) {
            const [numerator, denominator] = str.split('/').map(Number);
            return denominator ? numerator / denominator : 0;
        }
        return parseFloat(str) || 0;
    },

    // Format decimal to fraction string for display
    decimalToFraction: (decimal) => {
        if (decimal === 0.5) return '1/2';
        if (decimal === 0.25) return '1/4';
        if (decimal === 0.75) return '3/4';
        return decimal.toString();
    },

    // Generate item code from dimensions
    generateItemCode: (thickness, width, length) => {
        const t = utils.fractionToDecimal(thickness);
        const w = width;
        const l = length;

        // Handle fractional thickness (1/2)
        if (thickness.toString().includes('/')) {
            return `${thickness}-${w}-${l}`;
        }
        return `${t}-${w}-${l}`;
    },

    // Calculate board feet per piece
    calculateBoardFeet: (thickness, width, length) => {
        const t = utils.fractionToDecimal(thickness);
        const w = parseFloat(width);
        const l = parseFloat(length);

        // Formula: (thickness × width × length) / 12
        const boardFeet = (t * w * l) / 12;
        return parseFloat(boardFeet.toFixed(2));
    },

    // Format currency
    formatCurrency: (amount) => {
        return `₱${parseFloat(amount || 0).toFixed(2)}`;
    },

    // Format date
    formatDate: (date) => {
        if (!date) return '';
        const d = date.toDate ? date.toDate() : new Date(date);
        return d.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    },

    // Get current date/time string for datetime-local input
    getCurrentDateTime: () => {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        return `${year}-${month}-${day}T${hours}:${minutes}`;
    }
};

// ============================================
// NAVIGATION
// ============================================
document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const page = btn.dataset.page;

        // Update active nav button
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        // Show selected page
        document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
        document.getElementById(`${page}-page`).classList.add('active');

        // Load page data
        if (page === 'pos') {
            // Set up search and filter listeners when switching to POS page
            setTimeout(() => {
                setupPOSSearchAndFilter();
            }, 100);
            loadPOSPage();
        } else if (page === 'inventory') {
            loadInventoryPage();
        } else if (page === 'items') {
            loadItemsPage();
        } else if (page === 'transactions') {
            loadTransactionsPage();
        } else if (page === 'reports') {
            loadReportsPage();
        }
    });
});

// ============================================
// ITEM MANAGEMENT
// ============================================

let currentEditingItemId = null;

// Load all items
async function loadItems() {
    try {
        // Try to get items with orderBy, but fallback to without orderBy if index is missing
        let snapshot;
        try {
            snapshot = await db.collection('items').orderBy('code').get();
        } catch (orderError) {
            // If orderBy fails (likely missing index), try without orderBy
            console.warn('orderBy failed, loading without sorting:', orderError);
            snapshot = await db.collection('items').get();
        }

        const items = [];
        snapshot.forEach(doc => {
            items.push({ id: doc.id, ...doc.data() });
        });

        // Sort manually if orderBy failed
        if (items.length > 0 && items[0].code) {
            items.sort((a, b) => {
                if (!a.code || !b.code) return 0;
                const aParts = a.code.split('-').map(x => parseFloat(x) || 0);
                const bParts = b.code.split('-').map(x => parseFloat(x) || 0);
                for (let i = 0; i < Math.max(aParts.length, bParts.length); i++) {
                    const aVal = aParts[i] || 0;
                    const bVal = bParts[i] || 0;
                    if (aVal !== bVal) return aVal - bVal;
                }
                return a.code.localeCompare(b.code);
            });
        }

        return items;
    } catch (error) {
        console.error('Error loading items:', error);
        // Don't show alert on every page load, just log it
        return [];
    }
}

// Save item
async function saveItem(itemData) {
    try {
        // Calculate board feet per piece
        const boardFeetPerPiece = utils.calculateBoardFeet(
            itemData.thickness,
            itemData.width,
            itemData.length
        );

        // Calculate board feet per unit (for bundles: per piece * 10)
        const piecesPerBundle = itemData.unitType === 'bundle' ? parseInt(itemData.piecesPerBundle || 10) : 1;
        const boardFeetPerUnit = itemData.unitType === 'bundle'
            ? boardFeetPerPiece * piecesPerBundle
            : boardFeetPerPiece;

        const item = {
            thickness: itemData.thickness.toString(),
            width: parseFloat(itemData.width),
            length: parseFloat(itemData.length),
            unitType: itemData.unitType,
            piecesPerBundle: piecesPerBundle,
            price: parseFloat(itemData.price),
            boardFeetPerPiece: boardFeetPerPiece,
            boardFeetPerUnit: boardFeetPerUnit,
            code: utils.generateItemCode(itemData.thickness, itemData.width, itemData.length),
            createdAt: itemData.createdAt || firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        if (currentEditingItemId) {
            await db.collection('items').doc(currentEditingItemId).update(item);
            currentEditingItemId = null;
        } else {
            await db.collection('items').doc().set(item);
        }

        return true;
    } catch (error) {
        console.error('Error saving item:', error);
        alert('Error saving item: ' + error.message);
        return false;
    }
}

// Item form handler
const itemForm = document.getElementById('item-form');
if (itemForm) {
    itemForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const submitBtn = itemForm.querySelector('button[type="submit"]');
        const cancelBtn = document.getElementById('cancel-item-btn');
        const originalSubmitText = submitBtn ? submitBtn.textContent : 'Save Item';

        // Show loading state
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = 'Saving...';
            submitBtn.style.opacity = '0.6';
        }
        if (cancelBtn) {
            cancelBtn.disabled = true;
        }

        try {
            const itemData = {
                thickness: document.getElementById('item-thickness').value,
                width: document.getElementById('item-width').value,
                length: document.getElementById('item-length').value,
                unitType: document.getElementById('item-unit-type').value,
                piecesPerBundle: document.getElementById('item-pieces-per-bundle').value || 10,
                price: document.getElementById('item-price').value
            };

            const success = await saveItem(itemData);
            if (success) {
                closeModal('item-modal');
                loadItemsPage();
                // Always reload POS to update items list automatically
                loadPOSPage();
            }
        } catch (error) {
            console.error('Error in item form submission:', error);
            alert('Error saving item: ' + error.message);
        } finally {
            // Restore button state
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = originalSubmitText;
                submitBtn.style.opacity = '1';
            }
            if (cancelBtn) {
                cancelBtn.disabled = false;
            }
        }
    });
}

// Auto-calculate board feet and code
function updateBoardFeetDisplay() {
    const thickness = document.getElementById('item-thickness').value;
    const width = document.getElementById('item-width').value;
    const length = document.getElementById('item-length').value;
    const unitType = document.getElementById('item-unit-type').value;
    const piecesPerBundle = parseInt(document.getElementById('item-pieces-per-bundle').value || 10);

    if (thickness && width && length) {
        const code = utils.generateItemCode(thickness, width, length);
        const boardFeetPerPiece = utils.calculateBoardFeet(thickness, width, length);

        document.getElementById('item-code').value = code;

        if (unitType === 'bundle') {
            const boardFeetPerBundle = boardFeetPerPiece * piecesPerBundle;
            document.getElementById('item-board-feet').value =
                `${boardFeetPerPiece.toFixed(2)} bdft/piece (${boardFeetPerBundle.toFixed(2)} bdft/bundle)`;
        } else {
            document.getElementById('item-board-feet').value = boardFeetPerPiece.toFixed(2) + ' bdft/piece';
        }
    }
}

['item-thickness', 'item-width', 'item-length', 'item-pieces-per-bundle'].forEach(id => {
    document.getElementById(id).addEventListener('input', updateBoardFeetDisplay);
});

// Show/hide bundle fields
document.getElementById('item-unit-type').addEventListener('change', (e) => {
    const bundleGroup = document.getElementById('bundle-group');
    if (e.target.value === 'bundle') {
        bundleGroup.style.display = 'block';
    } else {
        bundleGroup.style.display = 'none';
    }
    updateBoardFeetDisplay();
});

// Load items page
async function loadItemsPage() {
    // Setup modal buttons when page loads
    setupModalButtons();
    setupModalCloseButtons();

    const items = await loadItems();
    const grid = document.getElementById('items-grid');

    if (items.length === 0) {
        grid.innerHTML = '<p class="empty-state">No items found. Click "Add New Item" to create one.</p>';
        return;
    }

    grid.innerHTML = items.map(item => `
        <div class="item-detail-card">
            <h3>${item.code}</h3>
            <div class="item-detail-row">
                <span class="item-detail-label">Dimensions:</span>
                <span class="item-detail-value">${item.thickness}" × ${item.width}" × ${item.length}'</span>
            </div>
            <div class="item-detail-row">
                <span class="item-detail-label">Unit Type:</span>
                <span class="item-detail-value">${item.unitType === 'bundle' ? 'Bundle (SAHIG)' : 'Piece'}</span>
            </div>
            ${item.unitType === 'bundle' ? `
            <div class="item-detail-row">
                <span class="item-detail-label">Pieces per Bundle:</span>
                <span class="item-detail-value">${item.piecesPerBundle}</span>
            </div>
            ` : ''}
            <div class="item-detail-row">
                <span class="item-detail-label">Board Feet/Piece:</span>
                <span class="item-detail-value">${item.boardFeetPerPiece.toFixed(2)} bdft</span>
            </div>
            ${item.unitType === 'bundle' ? `
            <div class="item-detail-row">
                <span class="item-detail-label">Board Feet/Bundle:</span>
                <span class="item-detail-value">${(item.boardFeetPerPiece * item.piecesPerBundle).toFixed(2)} bdft</span>
            </div>
            ` : ''}
            <div class="item-detail-row">
                <span class="item-detail-label">Price:</span>
                <span class="item-detail-value">${utils.formatCurrency(item.price)}</span>
            </div>
            <div class="item-actions">
                <button class="btn btn-primary btn-sm" onclick='editItem("${item.id}")'>Edit</button>
                <button class="btn btn-secondary btn-sm" onclick='loadItemsPage()'>Refresh</button>
            </div>
        </div>
    `).join('');
}

// Edit item
async function editItem(itemId) {
    try {
        const doc = await db.collection('items').doc(itemId).get();
        if (!doc.exists) {
            alert('Item not found');
            return;
        }

        const item = doc.data();
        currentEditingItemId = itemId;

        document.getElementById('item-thickness').value = item.thickness;
        document.getElementById('item-width').value = item.width;
        document.getElementById('item-length').value = item.length;
        document.getElementById('item-unit-type').value = item.unitType;
        document.getElementById('item-pieces-per-bundle').value = item.piecesPerBundle || 10;
        document.getElementById('item-price').value = item.price;
        document.getElementById('item-code').value = item.code;

        if (item.unitType === 'bundle') {
            document.getElementById('bundle-group').style.display = 'block';
            const boardFeetPerBundle = item.boardFeetPerUnit || (item.boardFeetPerPiece * (item.piecesPerBundle || 10));
            document.getElementById('item-board-feet').value =
                `${item.boardFeetPerPiece.toFixed(2)} bdft/piece (${boardFeetPerBundle.toFixed(2)} bdft/bundle)`;
        } else {
            document.getElementById('item-board-feet').value = item.boardFeetPerPiece.toFixed(2) + ' bdft/piece';
        }

        openModal('item-modal');
    } catch (error) {
        console.error('Error loading item:', error);
        alert('Error loading item: ' + error.message);
    }
}

// ============================================
// INVENTORY MANAGEMENT
// ============================================

// Get current stock for an item
async function getCurrentStock(itemId) {
    try {
        const movements = await db.collection('inventoryMovements')
            .where('itemId', '==', itemId)
            .orderBy('date', 'asc')
            .get();

        let stock = 0;
        movements.forEach(doc => {
            const movement = doc.data();
            if (movement.type === 'in') {
                stock += parseFloat(movement.quantity);
            } else if (movement.type === 'out') {
                stock -= parseFloat(movement.quantity);
            }
        });

        return stock;
    } catch (error) {
        console.error('Error getting stock:', error);
        return 0;
    }
}

// Get stock for all items - OPTIMIZED: Single query instead of N queries
async function getAllStocks() {
    try {
        const items = await loadItems();
        const stocks = {};

        // Initialize all items with 0 stock
        items.forEach(item => {
            stocks[item.id] = 0;
        });

        // Load all inventory movements in a single query (much faster!)
        try {
            const movementsSnapshot = await db.collection('inventoryMovements')
                .orderBy('date', 'asc')
                .get();

            // Calculate stock for each item by processing all movements
            movementsSnapshot.forEach(doc => {
                const movement = doc.data();
                const itemId = movement.itemId;

                // Only process if this item is in our items list
                if (stocks.hasOwnProperty(itemId)) {
                    if (movement.type === 'in') {
                        stocks[itemId] += parseFloat(movement.quantity || 0);
                    } else if (movement.type === 'out') {
                        stocks[itemId] -= parseFloat(movement.quantity || 0);
                    }
                }
            });
        } catch (movementError) {
            // If orderBy fails (missing index), try without orderBy
            console.warn('orderBy failed for movements, loading without sorting:', movementError);
            try {
                const movementsSnapshot = await db.collection('inventoryMovements').get();

                // Sort movements by date in memory
                const movements = [];
                movementsSnapshot.forEach(doc => {
                    movements.push(doc.data());
                });
                movements.sort((a, b) => {
                    const dateA = a.date?.toDate ? a.date.toDate() : new Date(a.date);
                    const dateB = b.date?.toDate ? b.date.toDate() : new Date(b.date);
                    return dateA - dateB;
                });

                // Calculate stock
                movements.forEach(movement => {
                    const itemId = movement.itemId;
                    if (stocks.hasOwnProperty(itemId)) {
                        if (movement.type === 'in') {
                            stocks[itemId] += parseFloat(movement.quantity || 0);
                        } else if (movement.type === 'out') {
                            stocks[itemId] -= parseFloat(movement.quantity || 0);
                        }
                    }
                });
            } catch (fallbackError) {
                console.error('Error loading movements:', fallbackError);
            }
        }

        return stocks;
    } catch (error) {
        console.error('Error in getAllStocks:', error);
        return {};
    }
}

// Save inventory movement
async function saveInventoryMovement(movementData) {
    try {
        // Check if stock OUT and validate sufficient stock
        if (movementData.type === 'out') {
            const currentStock = await getCurrentStock(movementData.itemId);
            if (parseFloat(movementData.quantity) > currentStock) {
                alert(`Insufficient stock! Current stock: ${currentStock} ${movementData.unit}`);
                return false;
            }
        }

        const movement = {
            itemId: movementData.itemId,
            type: movementData.type, // 'in' or 'out'
            quantity: parseFloat(movementData.quantity),
            unit: movementData.unit,
            cost: movementData.cost ? parseFloat(movementData.cost) : null,
            reference: movementData.reference,
            date: firebase.firestore.Timestamp.fromDate(new Date(movementData.date)),
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        await db.collection('inventoryMovements').doc().set(movement);
        return true;
    } catch (error) {
        console.error('Error saving movement:', error);
        alert('Error saving movement: ' + error.message);
        return false;
    }
}

// Movement form handler
const movementForm = document.getElementById('movement-form');
if (movementForm) {
    movementForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const submitBtn = movementForm.querySelector('button[type="submit"]');
        const cancelBtn = document.getElementById('cancel-movement-btn');
        const originalSubmitText = submitBtn ? submitBtn.textContent : 'Save Movement';

        // Show loading state
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = 'Saving...';
            submitBtn.style.opacity = '0.6';
        }
        if (cancelBtn) {
            cancelBtn.disabled = true;
        }

        try {
            // Get unit from display and convert "per bundle"/"per piece" to "bundle"/"piece"
            const unitDisplay = document.getElementById('movement-unit-display').textContent;
            const unit = unitDisplay.includes('bundle') ? 'bundle' : 'piece';

            const movementData = {
                itemId: document.getElementById('movement-item').value,
                type: document.getElementById('movement-type').value,
                quantity: document.getElementById('movement-quantity').value,
                unit: unit,
                cost: document.getElementById('movement-cost').value || null,
                reference: document.getElementById('movement-reference').value,
                date: document.getElementById('movement-date').value
            };

            const success = await saveInventoryMovement(movementData);
            if (success) {
                closeModal('movement-modal');
                loadInventoryPage();
            }
        } catch (error) {
            console.error('Error in movement form submission:', error);
            alert('Error saving movement: ' + error.message);
        } finally {
            // Restore button state
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = originalSubmitText;
                submitBtn.style.opacity = '1';
            }
            if (cancelBtn) {
                cancelBtn.disabled = false;
            }
        }
    });
}

// Update unit display and auto-fill cost when item changes
document.getElementById('movement-item').addEventListener('change', async (e) => {
    const itemId = e.target.value;
    if (!itemId) {
        // Clear cost and reset label if no item selected
        document.getElementById('movement-cost').value = '';
        document.getElementById('cost-label').textContent = 'Cost per Unit (₱)';
        return;
    }

    try {
        const doc = await db.collection('items').doc(itemId).get();
        if (doc.exists) {
            const item = doc.data();
            const unit = item.unitType === 'bundle' ? 'per bundle' : 'per piece';
            document.getElementById('movement-unit-display').textContent = unit;

            // Update cost label based on unit type
            const costLabel = document.getElementById('cost-label');
            if (item.unitType === 'bundle') {
                costLabel.textContent = 'Cost per Bundle (₱)';
            } else {
                costLabel.textContent = 'Cost per Piece (₱)';
            }

            // Auto-fill cost with item's price (only if movement type is 'in')
            const movementType = document.getElementById('movement-type').value;
            if (movementType === 'in' && item.price) {
                document.getElementById('movement-cost').value = parseFloat(item.price).toFixed(2);
            }
        }
    } catch (error) {
        console.error('Error loading item:', error);
    }
});

// Show/hide cost field for IN movements and auto-fill if item is selected
document.getElementById('movement-type').addEventListener('change', async (e) => {
    const costGroup = document.getElementById('cost-group');
    if (e.target.value === 'in') {
        costGroup.style.display = 'block';

        // Auto-fill cost if item is already selected
        const itemId = document.getElementById('movement-item').value;
        if (itemId) {
            try {
                const doc = await db.collection('items').doc(itemId).get();
                if (doc.exists) {
                    const item = doc.data();

                    // Update cost label based on unit type
                    const costLabel = document.getElementById('cost-label');
                    if (item.unitType === 'bundle') {
                        costLabel.textContent = 'Cost per Bundle (₱)';
                    } else {
                        costLabel.textContent = 'Cost per Piece (₱)';
                    }

                    if (item.price) {
                        document.getElementById('movement-cost').value = parseFloat(item.price).toFixed(2);
                    }
                }
            } catch (error) {
                console.error('Error loading item:', error);
            }
        } else {
            // Reset label if no item selected
            document.getElementById('cost-label').textContent = 'Cost per Unit (₱)';
        }
    } else {
        costGroup.style.display = 'none';
        // Clear cost when switching to OUT
        document.getElementById('movement-cost').value = '';
    }
});

// Load inventory page
async function loadInventoryPage() {
    // Setup modal buttons when page loads
    setupModalButtons();
    setupModalCloseButtons();

    // Load items for dropdown
    const items = await loadItems();
    const itemSelect = document.getElementById('movement-item');
    if (itemSelect) {
        itemSelect.innerHTML = '<option value="">Select item...</option>' +
            items.map(item => `<option value="${item.id}">${item.code}</option>`).join('');
    }

    // Load stock summary first
    await loadStockSummary();

    // Setup auto-filters if not already set
    setupInventoryFilters();

    // Load movements with pagination
    await loadInventoryMovements();
}

// Pagination state for inventory movements
let currentInventoryPage = 1;
let allInventoryMovements = [];
const itemsPerPage = 10;

// Load inventory movements with pagination
async function loadInventoryMovements() {
    try {
        currentInventoryPage = 1; // Reset to first page when loading

        // Get all movements (without limit for filtering)
        let query = db.collection('inventoryMovements').orderBy('date', 'desc');

        const typeFilter = document.getElementById('movement-type-filter')?.value;
        const dateFilter = document.getElementById('date-filter')?.value;

        if (typeFilter && typeFilter !== 'all') {
            query = query.where('type', '==', typeFilter);
        }

        if (dateFilter) {
            const startDate = new Date(dateFilter);
            startDate.setHours(0, 0, 0, 0);
            const endDate = new Date(dateFilter);
            endDate.setHours(23, 59, 59, 999);

            query = query
                .where('date', '>=', firebase.firestore.Timestamp.fromDate(startDate))
                .where('date', '<=', firebase.firestore.Timestamp.fromDate(endDate));
        }

        const snapshot = await query.get();
        const items = await loadItems();
        const itemsMap = {};
        items.forEach(item => { itemsMap[item.id] = item; });

        // Store all movements for pagination
        allInventoryMovements = await Promise.all(
            Array.from(snapshot.docs).map(async (doc) => {
                const movement = doc.data();
                const item = itemsMap[movement.itemId];
                const date = movement.date.toDate();

                return {
                    date: date,
                    itemCode: item ? item.code : 'N/A',
                    type: movement.type,
                    quantity: movement.quantity,
                    unit: movement.unit,
                    cost: movement.cost,
                    reference: movement.reference
                };
            })
        );

        // Render current page
        renderInventoryMovementsPage();
    } catch (error) {
        console.error('Error loading movements:', error);
        document.getElementById('inventory-movements').innerHTML =
            '<tr><td colspan="7" class="empty-state">Error loading movements</td></tr>';
        document.getElementById('inventory-pagination').innerHTML = '';
    }
}

// Render inventory movements for current page
function renderInventoryMovementsPage() {
    const tbody = document.getElementById('inventory-movements');
    const paginationContainer = document.getElementById('inventory-pagination');

    if (allInventoryMovements.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No movements found</td></tr>';
        paginationContainer.innerHTML = '';
        return;
    }

    // Calculate pagination
    const totalPages = Math.ceil(allInventoryMovements.length / itemsPerPage);
    const startIndex = (currentInventoryPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentPageMovements = allInventoryMovements.slice(startIndex, endIndex);

    // Render table rows
    tbody.innerHTML = currentPageMovements.map(movement => {
        return `
                    <tr>
                <td>${utils.formatDate(movement.date)}</td>
                <td>${movement.itemCode}</td>
                        <td><span class="badge ${movement.type === 'in' ? 'badge-success' : 'badge-danger'}">${movement.type.toUpperCase()}</span></td>
                        <td>${movement.quantity}</td>
                        <td>${movement.unit}</td>
                        <td>${movement.cost ? utils.formatCurrency(movement.cost) : movement.reference}</td>
                        <td>${movement.reference}</td>
                    </tr>
                `;
    }).join('');

    // Render pagination controls
    if (totalPages <= 1) {
        paginationContainer.innerHTML = '';
        return;
    }

    let paginationHTML = '<div class="pagination">';

    // Previous button
    if (currentInventoryPage > 1) {
        paginationHTML += `<button class="pagination-btn" onclick="goToInventoryPage(${currentInventoryPage - 1})">Previous</button>`;
    } else {
        paginationHTML += `<button class="pagination-btn" disabled>Previous</button>`;
    }

    // Page numbers
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= currentInventoryPage - 2 && i <= currentInventoryPage + 2)) {
            if (i === currentInventoryPage) {
                paginationHTML += `<button class="pagination-btn active">${i}</button>`;
            } else {
                paginationHTML += `<button class="pagination-btn" onclick="goToInventoryPage(${i})">${i}</button>`;
            }
        } else if (i === currentInventoryPage - 3 || i === currentInventoryPage + 3) {
            paginationHTML += `<span class="pagination-ellipsis">...</span>`;
        }
    }

    // Next button
    if (currentInventoryPage < totalPages) {
        paginationHTML += `<button class="pagination-btn" onclick="goToInventoryPage(${currentInventoryPage + 1})">Next</button>`;
    } else {
        paginationHTML += `<button class="pagination-btn" disabled>Next</button>`;
    }

    paginationHTML += `</div>`;
    paginationHTML += `<div class="pagination-info">Page ${currentInventoryPage} of ${totalPages} (${allInventoryMovements.length} total entries)</div>`;

    paginationContainer.innerHTML = paginationHTML;
}

// Go to specific page
function goToInventoryPage(page) {
    const totalPages = Math.ceil(allInventoryMovements.length / itemsPerPage);
    if (page >= 1 && page <= totalPages) {
        currentInventoryPage = page;
        renderInventoryMovementsPage();
    }
}

// Make function available globally
window.goToInventoryPage = goToInventoryPage;

// Load stock summary - now as a table
async function loadStockSummary() {
    const items = await loadItems();
    const stocks = await getAllStocks();
    const tbody = document.getElementById('stock-summary');

    if (items.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" class="empty-state">No items in inventory</td></tr>';
        return;
    }

    // Sort items by code
    items.sort((a, b) => {
        const aParts = a.code.split('-').map(x => parseFloat(x) || 0);
        const bParts = b.code.split('-').map(x => parseFloat(x) || 0);
        for (let i = 0; i < Math.max(aParts.length, bParts.length); i++) {
            const aVal = aParts[i] || 0;
            const bVal = bParts[i] || 0;
            if (aVal !== bVal) return aVal - bVal;
        }
        return 0;
    });

    tbody.innerHTML = items.map(item => {
        const stock = stocks[item.id] || 0;
        const unit = item.unitType === 'bundle' ? 'bundle' : 'piece';
        const stockDisplay = stock % 1 === 0 ? stock.toString() : stock.toFixed(2);
        let rowClass = '';

        if (stock > 50) {
            rowClass = 'stock-level-high';
        } else if (stock >= 20) {
            rowClass = 'stock-level-medium';
        } else {
            rowClass = 'stock-level-low';
        }

        return `
            <tr class="${rowClass}">
                <td>${item.code}</td>
                <td>${stockDisplay}</td>
                <td>${unit}</td>
            </tr>
        `;
    }).join('');
}

// ============================================
// POS SYSTEM
// ============================================

let currentCart = [];
let pendingCart = [];
let currentTransactionId = null;
let currentItem = null;
let actualStocks = {}; // Store actual stock values from inventory
let allPOSItems = []; // Store all items for filtering
let calculatorAmount = '0.00'; // Calculator state
let calculatorKeyboardHandler = null; // Keyboard handler for calculator
// Store event handlers to avoid duplicates
let posSearchInputHandler = null;
let posSearchBtnHandler = null;
let posTypeFilterHandler = null;
let posSearchKeypressHandler = null;

// Calculate available stock (actual stock - pending - cart)
function getAvailableStock(itemId) {
    const actualStock = actualStocks[itemId] || 0;

    // Calculate quantity in pending
    const pendingQty = pendingCart
        .filter(p => p.itemId === itemId)
        .reduce((sum, p) => sum + p.quantity, 0);

    // Calculate quantity in cart
    const cartQty = currentCart
        .filter(c => c.itemId === itemId)
        .reduce((sum, c) => sum + c.quantity, 0);

    // Available stock = actual stock - pending - cart
    const available = actualStock - pendingQty - cartQty;
    return Math.max(0, available); // Don't show negative stock
}

// Update stock display in item list
function updateItemListStockDisplay() {
    document.querySelectorAll('.pos-item-option').forEach(option => {
        const itemId = option.dataset.itemId;
        if (!itemId) return;

        // Calculate available stock
        const availableStock = getAvailableStock(itemId);

        // Get unit type from data attribute
        const unit = option.dataset.unit || 'piece';

        // Update stock display
        const stockDisplay = availableStock % 1 === 0 ? availableStock.toString() : availableStock.toFixed(2);
        const detailsElement = option.querySelector('.pos-item-details');
        if (detailsElement) {
            detailsElement.textContent = `Stock: ${stockDisplay} ${unit}`;
        }

        // Update out-of-stock class
        if (availableStock <= 0) {
            option.classList.add('out-of-stock');
        } else {
            option.classList.remove('out-of-stock');
        }
    });
}

// Load items for POS list
async function loadItemsForPOSList() {
    const itemList = document.getElementById('pos-item-list');

    try {
        // Show loading state
        itemList.innerHTML = '<div class="item-list-placeholder">Loading items...</div>';

        const items = await loadItems();

        if (!items || items.length === 0) {
            itemList.innerHTML = '<div class="item-list-placeholder">No items available. Please add items first.</div>';
            return;
        }

        // Get stocks with error handling
        let stocks = {};
        try {
            stocks = await getAllStocks();
            // Store actual stocks for later calculations
            actualStocks = { ...stocks };
        } catch (stockError) {
            console.error('Error loading stocks:', stockError);
            // Continue with empty stocks object
            actualStocks = {};
        }

        // Sort items by code for better organization
        items.sort((a, b) => {
            // Extract numbers from code for proper sorting (e.g., "1-2-3" vs "2-4-6")
            const aParts = a.code.split('-').map(x => parseFloat(x) || 0);
            const bParts = b.code.split('-').map(x => parseFloat(x) || 0);

            for (let i = 0; i < Math.max(aParts.length, bParts.length); i++) {
                const aVal = aParts[i] || 0;
                const bVal = bParts[i] || 0;
                if (aVal !== bVal) {
                    return aVal - bVal;
                }
            }
            return 0;
        });

        // Store all items for filtering
        allPOSItems = items;

        // Set up search and filter listeners (in case they weren't set up yet)
        setupPOSSearchAndFilter();

        // Render items with filters applied
        renderPOSItems();

    } catch (error) {
        console.error('Error loading items for POS list:', error);
        itemList.innerHTML = '<div class="item-list-placeholder">Error loading items. Please refresh the page.<br><small>' + error.message + '</small></div>';
    }
}

// Render POS items with search and filter applied
function renderPOSItems() {
    const itemList = document.getElementById('pos-item-list');
    if (!itemList) return;

    // If items haven't loaded yet, don't render
    if (!allPOSItems || allPOSItems.length === 0) {
        return;
    }

    // Get search term and filter type
    const searchInput = document.getElementById('pos-item-search');
    const typeFilter = document.getElementById('pos-item-type-filter');

    const searchTerm = (searchInput?.value || '').toLowerCase().trim();
    const filterType = typeFilter?.value || 'all';

    // Filter items
    let filteredItems = allPOSItems.filter(item => {
        // Apply type filter
        if (filterType === 'lumber' && item.unitType === 'bundle') return false;
        if (filterType === 'sahig' && item.unitType !== 'bundle') return false;

        // Apply search filter
        if (searchTerm) {
            return item.code.toLowerCase().includes(searchTerm);
        }

        return true;
    });

    if (filteredItems.length === 0) {
        itemList.innerHTML = '<div class="item-list-placeholder">No items match your search/filter criteria.</div>';
        return;
    }

    // Render items with available stock (actual stock - pending - cart)
    itemList.innerHTML = filteredItems.map(item => {
        const availableStock = getAvailableStock(item.id);
        const unit = item.unitType === 'bundle' ? 'bundle' : 'piece';
        let optionClass = 'pos-item-option';

        if (availableStock <= 0) {
            optionClass += ' out-of-stock';
        }

        const sahigBadge = item.unitType === 'bundle' ? '<span style="background: var(--accent-color); color: white; padding: 0.2rem 0.5rem; border-radius: 4px; font-size: 0.75rem; font-weight: 600; margin-left: 0.5rem;">SAHIG</span>' : '';

        // Format stock display - show whole numbers if no decimals
        const stockDisplay = availableStock % 1 === 0 ? availableStock.toString() : availableStock.toFixed(2);

        return `
            <button class="${optionClass}" data-item-id="${item.id}" data-item-code="${item.code}" data-unit="${unit}">
                    <div class="pos-item-code">${item.code}${sahigBadge}</div>
                    <div class="pos-item-details">Stock: ${stockDisplay} ${unit}</div>
                    <div class="pos-item-price">${utils.formatCurrency(item.price)}</div>
                </button>
            `;
    }).join('');

    // Add click handlers
    document.querySelectorAll('.pos-item-option').forEach(option => {
        option.addEventListener('click', () => selectItemFromList(option.dataset.itemId));
    });
}

// Select item from list
async function selectItemFromList(itemId) {
    try {
        // Remove selected class from all options
        document.querySelectorAll('.pos-item-option').forEach(opt => opt.classList.remove('selected'));

        // Add selected class to clicked option
        const selectedOption = document.querySelector(`[data-item-id="${itemId}"]`);
        if (selectedOption) {
            selectedOption.classList.add('selected');
        }

        const doc = await db.collection('items').doc(itemId).get();
        if (!doc.exists) {
            alert('Item not found');
            return;
        }

        const item = doc.data();
        // Show available stock (actual stock - pending - cart)
        const availableStock = getAvailableStock(itemId);

        // Update item details display
        document.getElementById('pos-item-price-display').textContent = utils.formatCurrency(item.price);
        document.getElementById('pos-item-stock-display').textContent = availableStock.toFixed(2);
        document.getElementById('pos-item-quantity').value = '1';

        // Show the details section
        document.getElementById('selected-item-details').style.display = 'block';

        // Store current item
        currentItem = { id: itemId, ...item };

    } catch (error) {
        console.error('Error selecting item:', error);
        alert('Error loading item: ' + error.message);
    }
}

// Add item to pending
function addItemToPending() {
    console.log('addItemToPending called', { currentItem, pendingCart });

    if (!currentItem) {
        alert('Please select an item first');
        return;
    }

    const quantityInput = document.getElementById('pos-item-quantity');
    const stockDisplay = document.getElementById('pos-item-stock-display');

    if (!quantityInput || !stockDisplay) {
        console.error('Required elements not found');
        alert('Error: Form elements not found. Please refresh the page.');
        return;
    }

    const quantity = parseFloat(quantityInput.value);
    const stock = parseFloat(stockDisplay.textContent);

    if (isNaN(quantity) || quantity <= 0) {
        alert('Quantity must be greater than 0');
        return;
    }

    // Allow adding items even with 0 stock (for ordering/planning purposes)
    // Only warn if stock is available and quantity exceeds it
    if (!isNaN(stock) && stock > 0 && quantity > stock) {
        const proceed = confirm(`Insufficient stock! Available: ${stock}. Do you want to proceed anyway?`);
        if (!proceed) {
            return;
        }
    }

    console.log('Adding item to pending:', {
        itemCode: currentItem.code,
        quantity,
        stock,
        pendingCartLength: pendingCart.length
    });

    // Calculate board feet per unit
    const boardFeetPerUnit = currentItem.unitType === 'bundle'
        ? (currentItem.boardFeetPerPiece * (currentItem.piecesPerBundle || 10))
        : currentItem.boardFeetPerPiece;

    // Check if item already in pending
    const existingIndex = pendingCart.findIndex(p => p.itemId === currentItem.id);

    if (existingIndex >= 0) {
        pendingCart[existingIndex].quantity += quantity;
    } else {
        pendingCart.push({
            itemId: currentItem.id,
            code: currentItem.code,
            price: currentItem.price,
            quantity: quantity,
            unit: currentItem.unitType === 'bundle' ? 'bundle' : 'piece',
            boardFeetPerUnit: boardFeetPerUnit
        });
    }

    // Update pending display
    updatePendingDisplay();

    // Update stock display in item list
    updateItemListStockDisplay();

    console.log('Item added to pending. Pending cart now has', pendingCart.length, 'items');

    // Reset selection
    document.getElementById('selected-item-details').style.display = 'none';
    document.querySelectorAll('.pos-item-option').forEach(opt => opt.classList.remove('selected'));
    currentItem = null;
}

// Update pending items display
function updatePendingDisplay() {
    const pendingList = document.getElementById('pending-items-list');
    const addAllBtn = document.getElementById('add-all-to-cart-btn');

    if (!pendingList) {
        console.error('pending-items-list element not found');
        return;
    }

    if (pendingCart.length === 0) {
        pendingList.innerHTML = '<p class="empty-state-small">No items selected yet</p>';
        if (addAllBtn) addAllBtn.disabled = true;
        return;
    }

    if (addAllBtn) addAllBtn.disabled = false;

    console.log('Updating pending display with', pendingCart.length, 'items');

    pendingList.innerHTML = pendingCart.map((item, index) => {
        const subtotal = item.price * item.quantity;
        const stockDisplay = item.quantity % 1 === 0 ? item.quantity.toString() : item.quantity.toFixed(2);

        return `
            <div class="pending-item">
                <div class="pending-item-info">
                    <div class="pending-item-code">${item.code}</div>
                    <div class="pending-item-details">${utils.formatCurrency(item.price)} × ${stockDisplay} ${item.unit}</div>
                    <div class="pending-item-total">${utils.formatCurrency(subtotal)}</div>
                </div>
                <div class="pending-item-actions">
                    <button class="btn-icon" onclick='updatePendingItem(${index}, -1)' style="font-size: 1.2rem;">-</button>
                    <span style="min-width: 2rem; text-align: center; font-weight: 600;">${stockDisplay}</span>
                    <button class="btn-icon" onclick='updatePendingItem(${index}, 1)' style="font-size: 1.2rem;">+</button>
                    <button class="btn-icon" onclick='removePendingItem(${index})' style="color: var(--danger-color); font-size: 1.5rem; margin-left: 0.5rem;">×</button>
                </div>
            </div>
        `;
    }).join('');
}

// Update pending item quantity
function updatePendingItem(index, delta) {
    pendingCart[index].quantity += delta;
    if (pendingCart[index].quantity <= 0) {
        pendingCart.splice(index, 1);
    }
    updatePendingDisplay();
    updateItemListStockDisplay();
}

// Remove pending item
function removePendingItem(index) {
    pendingCart.splice(index, 1);
    updatePendingDisplay();
    updateItemListStockDisplay();
}

// Make functions globally accessible for onclick handlers
window.updatePendingItem = updatePendingItem;
window.removePendingItem = removePendingItem;
window.addItemToPending = addItemToPending;
window.addAllPendingToCart = addAllPendingToCart;

// Add all pending items to cart
function addAllPendingToCart() {
    if (pendingCart.length === 0) {
        alert('No items in pending list');
        return;
    }

    // Add each pending item to cart
    pendingCart.forEach(pendingItem => {
        // Check if item already in cart
        const existingIndex = currentCart.findIndex(c => c.itemId === pendingItem.itemId);

        if (existingIndex >= 0) {
            currentCart[existingIndex].quantity += pendingItem.quantity;
        } else {
            currentCart.push({
                itemId: pendingItem.itemId,
                code: pendingItem.code,
                price: pendingItem.price,
                quantity: pendingItem.quantity,
                unit: pendingItem.unit,
                boardFeetPerUnit: pendingItem.boardFeetPerUnit
            });
        }
    });

    // Clear pending cart
    pendingCart = [];
    updatePendingDisplay();
    updateCartDisplay();
    updateItemListStockDisplay();
}

// Load POS page
async function loadPOSPage() {
    // Check if Firebase is initialized
    if (!db) {
        console.error('Firebase not initialized');
        document.getElementById('pos-item-list').innerHTML = '<div class="item-list-placeholder">Error: Firebase not initialized. Please refresh the page.</div>';
        return;
    }

    // Set up search and filter listeners before loading items
    setupPOSSearchAndFilter();

    await loadItemsForPOSList();

    // Reset cart and pending
    currentCart = [];
    pendingCart = [];
    updateCartDisplay();
    updatePendingDisplay();

    // Generate new transaction ID and update display
    currentTransactionId = 'TXN-' + Date.now();
    const transactionNumberEl = document.getElementById('transaction-number');
    const transactionDateEl = document.getElementById('transaction-date');

    if (transactionNumberEl) {
        transactionNumberEl.textContent = currentTransactionId.substring(4);
    }

    if (transactionDateEl) {
        const now = new Date();
        transactionDateEl.textContent = now.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }
}

// Load items for POS
async function loadItemsForPOS() {
    try {
        const items = await loadItems();
        const stocks = await getAllStocks();
        const itemList = document.getElementById('item-list');
        const filterType = document.getElementById('item-type-filter')?.value || 'all';

        if (items.length === 0) {
            itemList.innerHTML = '<p class="empty-state">No items available. Please add items first.</p>';
            return;
        }

        // Filter items based on type
        let filteredItems = items;
        if (filterType === 'regular') {
            filteredItems = items.filter(item => item.unitType === 'piece');
        } else if (filterType === 'sahig') {
            filteredItems = items.filter(item => item.unitType === 'bundle');
        }

        if (filteredItems.length === 0) {
            itemList.innerHTML = '<p class="empty-state">No items match the selected filter.</p>';
            return;
        }

        // Sort items by code for better organization
        filteredItems.sort((a, b) => {
            // Extract numbers from code for proper sorting (e.g., "1-2-3" vs "2-4-6")
            const aParts = a.code.split('-').map(x => parseFloat(x) || 0);
            const bParts = b.code.split('-').map(x => parseFloat(x) || 0);

            for (let i = 0; i < Math.max(aParts.length, bParts.length); i++) {
                const aVal = aParts[i] || 0;
                const bVal = bParts[i] || 0;
                if (aVal !== bVal) {
                    return aVal - bVal;
                }
            }
            return 0;
        });

        itemList.innerHTML = filteredItems.map(item => {
            const stock = stocks[item.id] || 0;
            const unit = item.unitType === 'bundle' ? 'bundle' : 'piece';
            let cardClass = 'item-card';

            if (stock === 0) {
                cardClass += ' out-of-stock';
            } else if (stock < 10) {
                cardClass += ' low-stock';
            }

            const sahigBadge = item.unitType === 'bundle' ? '<span style="background: var(--accent-color); color: white; padding: 0.2rem 0.5rem; border-radius: 4px; font-size: 0.75rem; font-weight: 600; margin-left: 0.5rem;">SAHIG</span>' : '';

            // Format stock display - show whole numbers if no decimals
            const stockDisplay = stock % 1 === 0 ? stock.toString() : stock.toFixed(2);

            return `
                <div class="${cardClass}" data-item-code="${item.code.toLowerCase()}" onclick='selectItemForPOS("${item.id}")'>
                    <div class="item-code">${item.code}${sahigBadge}</div>
                    <div class="item-price">${utils.formatCurrency(item.price)}</div>
                    <div class="item-stock">Stock: ${stockDisplay} ${unit}</div>
                </div>
            `;
        }).join('');

        // Apply search filter if there's a search term
        const searchTerm = document.getElementById('item-search')?.value || '';
        if (searchTerm) {
            filterPOSItems();
        }
    } catch (error) {
        console.error('Error loading items for POS:', error);
        document.getElementById('item-list').innerHTML = '<p class="empty-state">Error loading items. Please refresh the page.</p>';
    }
}

// Select item for POS
async function selectItemForPOS(itemId) {
    try {
        const doc = await db.collection('items').doc(itemId).get();
        if (!doc.exists) {
            alert('Item not found');
            return;
        }

        const item = doc.data();
        const stock = await getCurrentStock(itemId);

        if (stock <= 0) {
            alert('Item is out of stock!');
            return;
        }

        currentItem = { id: itemId, ...item };
        document.getElementById('quantity-item-name').textContent = `Item: ${item.code}`;
        document.getElementById('quantity-input').value = '1';
        document.getElementById('quantity-available').textContent = stock.toFixed(2);
        document.getElementById('quantity-available-unit').textContent =
            item.unitType === 'bundle' ? 'bundle' : 'piece';
        document.getElementById('quantity-unit').textContent =
            item.unitType === 'bundle' ? 'bundle' : 'piece';

        document.getElementById('quantity-warning').style.display = 'none';
        openModal('quantity-modal');
    } catch (error) {
        console.error('Error loading item:', error);
        alert('Error loading item: ' + error.message);
    }
}

// Add to cart
const addToCartBtn = document.getElementById('add-to-cart-btn');
if (addToCartBtn) {
    addToCartBtn.addEventListener('click', () => {
        const quantity = parseFloat(document.getElementById('quantity-input').value);
        const available = parseFloat(document.getElementById('quantity-available').textContent);

        if (quantity <= 0) {
            alert('Quantity must be greater than 0');
            return;
        }

        if (quantity > available) {
            document.getElementById('quantity-warning').style.display = 'block';
            return;
        }

        // Check if item already in cart
        const existingIndex = currentCart.findIndex(c => c.itemId === currentItem.id);

        if (existingIndex >= 0) {
            currentCart[existingIndex].quantity += quantity;
        } else {
            // Calculate board feet per unit
            const boardFeetPerUnit = currentItem.unitType === 'bundle'
                ? (currentItem.boardFeetPerPiece * (currentItem.piecesPerBundle || 10))
                : currentItem.boardFeetPerPiece;

            currentCart.push({
                itemId: currentItem.id,
                code: currentItem.code,
                price: currentItem.price,
                quantity: quantity,
                unit: currentItem.unitType === 'bundle' ? 'bundle' : 'piece',
                boardFeetPerUnit: boardFeetPerUnit
            });
        }

        closeModal('quantity-modal');
        updateCartDisplay();
        // updateItemListStockDisplay is already called in updateCartDisplay
    });
}

// Update cart display
function updateCartDisplay() {
    const cartItems = document.getElementById('cart-items');

    if (currentCart.length === 0) {
        cartItems.innerHTML = '<p class="empty-state">Cart is empty</p>';
        const totalAmountEl = document.getElementById('total-amount');
        if (totalAmountEl) {
            totalAmountEl.textContent = utils.formatCurrency(0);
        }
        // Update stock display when cart is cleared
        updateItemListStockDisplay();
        return;
    }

    let totalAmount = 0;
    let totalBoardFeet = 0;

    cartItems.innerHTML = currentCart.map((item, index) => {
        const subtotal = item.price * item.quantity;
        const boardFeet = item.boardFeetPerUnit * item.quantity;
        totalAmount += subtotal;
        totalBoardFeet += boardFeet;

        return `
            <div class="cart-item">
                <div class="cart-item-info">
                    <div class="cart-item-name">${item.code}</div>
                    <div class="cart-item-details">
                        ${utils.formatCurrency(item.price)} × ${item.quantity} ${item.unit}
                    </div>
                    <div class="cart-item-subtotal" style="font-weight: 700; color: var(--success-color); margin-top: 0.25rem;">
                        Subtotal: ${utils.formatCurrency(subtotal)}
                    </div>
                </div>
                <div class="cart-item-actions">
                    <button class="btn-icon" onclick='updateCartItem(${index}, -1)'>-</button>
                    <span class="cart-item-qty">${item.quantity}</span>
                    <button class="btn-icon" onclick='updateCartItem(${index}, 1)'>+</button>
                    <button class="btn-icon" onclick='removeCartItem(${index})' style="color: var(--danger-color);">×</button>
                </div>
            </div>
        `;
    }).join('');

    const totalAmountEl = document.getElementById('total-amount');
    if (totalAmountEl) {
        totalAmountEl.textContent = utils.formatCurrency(totalAmount);
    }

    // Update stock display in item list
    updateItemListStockDisplay();
}

// Update cart item quantity
function updateCartItem(index, delta) {
    currentCart[index].quantity += delta;
    if (currentCart[index].quantity <= 0) {
        currentCart.splice(index, 1);
    }
    updateCartDisplay();
    // updateItemListStockDisplay is already called in updateCartDisplay
}

// Remove cart item
function removeCartItem(index) {
    currentCart.splice(index, 1);
    updateCartDisplay();
    // updateItemListStockDisplay is already called in updateCartDisplay
}

// Clear cart
function clearCart() {
    if (confirm('Clear cart? This will remove all items from the cart.')) {
        currentCart = [];
        updateCartDisplay();
        // Hide payment calculator if visible
        hidePaymentCalculator();
    }
}

// Handle checkout button click
function handleCheckoutClick() {
    if (currentCart.length === 0) {
        alert('Cart is empty!');
        return;
    }
    showPaymentCalculator();
}

// Make functions globally accessible
window.clearCart = clearCart;
window.updateCartItem = updateCartItem;
window.removeCartItem = removeCartItem;
window.handleCheckoutClick = handleCheckoutClick;

// Calculator input handler
function calculatorInput(value) {
    console.log('calculatorInput called with:', value, 'current amount:', calculatorAmount);

    // Prevent multiple decimal points
    if (value === '.' && calculatorAmount.includes('.')) {
        return;
    }

    // Reset if starting fresh
    if (calculatorAmount === '0.00' || calculatorAmount === '0') {
        calculatorAmount = value === '.' ? '0.' : value;
    } else {
        // Limit to 2 decimal places
        if (calculatorAmount.includes('.')) {
            const parts = calculatorAmount.split('.');
            if (parts[1] && parts[1].length >= 2 && value !== '.') {
                return; // Already has 2 decimal places
            }
        }
        calculatorAmount += value;
    }

    console.log('Updated calculatorAmount to:', calculatorAmount);
    updateCalculatorDisplay();
    updatePaymentChange();
}

// Calculator clear
function calculatorClear() {
    calculatorAmount = '0.00';
    updateCalculatorDisplay();
    updatePaymentChange();
}

// Calculator delete (backspace)
function calculatorDelete() {
    if (calculatorAmount.length > 1) {
        calculatorAmount = calculatorAmount.slice(0, -1);
    } else {
        calculatorAmount = '0.00';
    }
    updateCalculatorDisplay();
    updatePaymentChange();
}

// Calculator enter
function calculatorEnter() {
    const completeBtn = document.getElementById('complete-payment-btn');
    if (completeBtn && !completeBtn.disabled) {
        processPayment();
    }
}

// Update calculator display
function updateCalculatorDisplay() {
    const display = document.getElementById('payment-amount-display');
    if (display) {
        // Format the display nicely
        let formatted = calculatorAmount;
        // If it's a whole number, show it as is, otherwise show with decimals
        if (formatted === '0.00' || formatted === '0') {
            formatted = '0.00';
        } else if (!formatted.includes('.')) {
            // Show as is if no decimal, but allow typing
            formatted = formatted;
        } else {
            // Ensure proper decimal formatting
            const parts = formatted.split('.');
            if (parts[1].length === 0) {
                formatted = formatted; // Allow typing after decimal
            } else if (parts[1].length > 2) {
                formatted = parseFloat(formatted).toFixed(2);
            } else {
                formatted = formatted; // Show as typed
            }
        }
        display.textContent = formatted;
        console.log('Display updated to:', formatted);
    } else {
        console.error('payment-amount-display element not found!');
    }
}

// Make calculator functions globally accessible
window.calculatorInput = calculatorInput;
window.hidePaymentCalculator = hidePaymentCalculator;
window.calculatorClear = calculatorClear;
window.calculatorDelete = calculatorDelete;
window.calculatorEnter = calculatorEnter;

// Show payment calculator
function showPaymentCalculator() {
    const checkoutBtn = document.getElementById('checkout-btn');
    const paymentCalc = document.getElementById('payment-calculator');
    const receipt = document.getElementById('transaction-receipt');
    const cartItems = document.getElementById('cart-items');
    const cartHeader = document.querySelector('.cart-header');
    const cartFooter = document.querySelector('.cart-footer');
    const cartSummary = document.querySelector('.cart-summary');
    const totalAmount = calculateCartTotal();

    // Hide checkout button and receipt
    if (checkoutBtn) checkoutBtn.style.display = 'none';
    if (receipt) receipt.style.display = 'none';

    // Hide cart header, items and total amount section
    if (cartHeader) cartHeader.style.display = 'none';
    if (cartItems) cartItems.style.display = 'none';
    if (cartSummary) cartSummary.style.display = 'none';

    // Show calculator
    if (paymentCalc) {
        paymentCalc.style.display = 'flex';
        document.getElementById('payment-total-display').textContent = utils.formatCurrency(totalAmount);
        calculatorAmount = '0.00';
        updateCalculatorDisplay();
        updatePaymentChange(); // This will show/hide change display appropriately

        // Ensure change display is visible
        const changeDisplay = document.getElementById('payment-change-display');
        if (changeDisplay) {
            changeDisplay.style.display = 'flex';
            changeDisplay.style.visibility = 'visible';
            changeDisplay.style.opacity = '1';
            changeDisplay.style.height = 'auto';
            changeDisplay.style.minHeight = '70px';
        }

        // Ensure confirm button is visible and properly disabled
        const confirmBtn = document.getElementById('complete-payment-btn');
        if (confirmBtn) {
            confirmBtn.disabled = true;
            confirmBtn.style.display = 'block';
        }

        // Set up keyboard listeners
        setupCalculatorKeyboard();
    }
}

// Hide payment calculator
function hidePaymentCalculator() {
    const checkoutBtn = document.getElementById('checkout-btn');
    const paymentCalc = document.getElementById('payment-calculator');
    const receipt = document.getElementById('transaction-receipt');
    const cartHeader = document.querySelector('.cart-header');
    const cartItems = document.getElementById('cart-items');
    const cartSummary = document.querySelector('.cart-summary');

    // Show checkout button and cart elements
    if (checkoutBtn) checkoutBtn.style.display = 'block';
    if (cartHeader) cartHeader.style.display = 'flex';
    if (cartItems) cartItems.style.display = 'block';
    if (cartSummary) cartSummary.style.display = 'block';

    // Hide calculator and receipt
    if (paymentCalc) paymentCalc.style.display = 'none';
    if (receipt) receipt.style.display = 'none';
}

// Show transaction receipt in the same calculator UI
function showTransactionReceipt(transactionData) {
    const paymentCalc = document.getElementById('payment-calculator');
    const calcBody = paymentCalc ? paymentCalc.querySelector('.payment-calc-body') : null;

    if (!paymentCalc || !calcBody) {
        console.error('Payment calculator elements not found');
        return;
    }

    // Keep calculator visible but replace body content with receipt
    const dateStr = transactionData.date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });

    calcBody.innerHTML = `
        <div class="receipt-content">
            <div class="receipt-company">
                <h3>MJ WOOD</h3>
                <p>Furniture Manufacturing</p>
                <p>Duyong, Concepcion, San Simon, Pampanga</p>
            </div>
            
            <div class="receipt-transaction-info">
                <div class="receipt-row">
                    <span>Transaction #:</span>
                    <span><strong>${transactionData.transactionId.replace('TXN-', '')}</strong></span>
                </div>
                <div class="receipt-row">
                    <span>Date:</span>
                    <span>${dateStr}</span>
                </div>
            </div>
            
            <div class="receipt-divider"></div>
            
            <div class="receipt-items">
                <div class="receipt-items-header">
                    <span>Item</span>
                    <span>Qty</span>
                    <span>Price</span>
                    <span>Subtotal</span>
                </div>
                ${transactionData.items.map(item => `
                    <div class="receipt-item-row">
                        <span class="receipt-item-code">${item.code}</span>
                        <span>${item.quantity} ${item.unit}</span>
                        <span>${utils.formatCurrency(item.price)}</span>
                        <span><strong>${utils.formatCurrency(item.subtotal)}</strong></span>
                    </div>
                `).join('')}
            </div>
            
            <div class="receipt-divider"></div>
            
            <div class="receipt-totals">
                <div class="receipt-total-row">
                    <span>Total Board Feet:</span>
                    <span><strong>${transactionData.totalBoardFeet.toFixed(2)} bdft</strong></span>
                </div>
                <div class="receipt-total-row">
                    <span>Total Amount:</span>
                    <span><strong>${utils.formatCurrency(transactionData.totalAmount)}</strong></span>
                </div>
                <div class="receipt-total-row">
                    <span>Amount Received:</span>
                    <span>${utils.formatCurrency(transactionData.amountReceived)}</span>
                </div>
                <div class="receipt-total-row receipt-change">
                    <span>Change:</span>
                    <span><strong>${utils.formatCurrency(transactionData.change)}</strong></span>
                </div>
            </div>
            
            <div class="receipt-footer">
                <p>Thank you for your purchase!</p>
            </div>
            
            <div class="receipt-actions" style="margin-top: auto; padding-top: 1rem; padding-bottom: 0.75rem; border-top: 2px solid var(--border-color); background: white; position: sticky; bottom: 0; width: 100%; display: flex; flex-direction: column;">
                <button class="btn btn-primary btn-block" onclick="closeReceiptAndReturnToCheckout()" style="width: 100%; padding: 0.75rem; font-size: 1rem; font-weight: 600; background: var(--primary-color); color: white; border: none; border-radius: var(--radius-sm); cursor: pointer;">Back to Checkout</button>
            </div>
        </div>
    `;

    // Update header to show "Transaction Receipt"
    const calcHeader = paymentCalc.querySelector('.payment-calc-header h4');
    if (calcHeader) {
        calcHeader.textContent = 'Transaction Receipt';
    }

    // Hide back button
    const backBtn = paymentCalc.querySelector('.payment-calc-back');
    if (backBtn) {
        backBtn.style.display = 'none';
    }
}

// Close receipt and return to checkout
function closeReceiptAndReturnToCheckout() {
    const paymentCalc = document.getElementById('payment-calculator');
    const checkoutBtn = document.getElementById('checkout-btn');
    const cartHeader = document.querySelector('.cart-header');
    const cartItems = document.getElementById('cart-items');
    const cartSummary = document.querySelector('.cart-summary');

    // Hide calculator
    if (paymentCalc) {
        paymentCalc.style.display = 'none';
    }

    // Show checkout button and cart elements
    if (checkoutBtn) checkoutBtn.style.display = 'block';
    if (cartHeader) cartHeader.style.display = 'flex';
    if (cartItems) cartItems.style.display = 'block';
    if (cartSummary) cartSummary.style.display = 'block';

    // Remove keyboard listeners
    removeCalculatorKeyboard();

    // Reload POS page to reset everything
    loadPOSPage();
}

// Close receipt (legacy function for separate receipt section)
function closeReceipt() {
    const receipt = document.getElementById('transaction-receipt');
    const checkoutBtn = document.getElementById('checkout-btn');

    if (receipt) receipt.style.display = 'none';
    if (checkoutBtn) checkoutBtn.style.display = 'block';
}

// Make functions globally accessible
window.closeReceipt = closeReceipt;
window.closeReceiptAndReturnToCheckout = closeReceiptAndReturnToCheckout;

// Calculate cart total
function calculateCartTotal() {
    return currentCart.reduce((total, item) => {
        return total + (item.price * item.quantity);
    }, 0);
}

// Update payment change display
function updatePaymentChange() {
    const amountReceived = parseFloat(calculatorAmount) || 0;
    const totalAmount = calculateCartTotal();
    const change = amountReceived - totalAmount;
    const changeDisplay = document.getElementById('payment-change-display');
    const changeAmount = document.getElementById('payment-change-amount');
    const completeBtn = document.getElementById('complete-payment-btn');

    // Always show change display - force visibility
    if (!changeDisplay) return;

    changeDisplay.style.display = 'flex';
    changeDisplay.style.visibility = 'visible';
    changeDisplay.style.opacity = '1';
    changeDisplay.style.height = 'auto';

    if (calculatorAmount && calculatorAmount !== '0.00' && calculatorAmount !== '0') {
        if (change >= 0) {
            changeAmount.textContent = utils.formatCurrency(change);
            changeAmount.style.color = '#8b4513';
            if (completeBtn) completeBtn.disabled = false;
        } else {
            changeAmount.textContent = utils.formatCurrency(Math.abs(change)) + ' (Insufficient)';
            changeAmount.style.color = '#8b4513';
            if (completeBtn) completeBtn.disabled = true;
        }
    } else {
        changeAmount.textContent = utils.formatCurrency(0);
        changeAmount.style.color = '#8b4513';
        if (completeBtn) completeBtn.disabled = true;
    }
}

// Process payment and complete checkout
async function processPayment() {
    const amountReceived = parseFloat(calculatorAmount) || 0;
    const totalAmount = calculateCartTotal();

    if (amountReceived < totalAmount) {
        alert('Amount received is less than total amount!');
        return;
    }

    if (currentCart.length === 0) {
        alert('Cart is empty!');
        return;
    }

    // Show loading spinner
    const loadingSpinner = document.getElementById('payment-loading');
    const calcBody = document.querySelector('.payment-calc-body');
    if (loadingSpinner && calcBody) {
        loadingSpinner.style.display = 'flex';
        // Disable all buttons
        const allButtons = calcBody.querySelectorAll('button');
        allButtons.forEach(btn => btn.disabled = true);
    }

    try {
        const batch = db.batch();
        const transactionRef = db.collection('transactions').doc();

        let totalAmountCalc = 0;
        let totalBoardFeet = 0;
        const items = [];

        // Process each item in cart
        for (const cartItem of currentCart) {
            // Check stock again
            const stock = await getCurrentStock(cartItem.itemId);
            if (stock < cartItem.quantity) {
                alert(`Insufficient stock for ${cartItem.code}. Available: ${stock} ${cartItem.unit}`);
                return;
            }

            // Calculate totals
            const subtotal = cartItem.price * cartItem.quantity;
            const boardFeet = cartItem.boardFeetPerUnit * cartItem.quantity;
            totalAmountCalc += subtotal;
            totalBoardFeet += boardFeet;

            items.push({
                itemId: cartItem.itemId,
                code: cartItem.code,
                quantity: cartItem.quantity,
                unit: cartItem.unit,
                price: cartItem.price,
                subtotal: subtotal,
                boardFeet: boardFeet
            });

            // Create inventory movement (OUT)
            const movementRef = db.collection('inventoryMovements').doc();
            batch.set(movementRef, {
                itemId: cartItem.itemId,
                type: 'out',
                quantity: cartItem.quantity,
                unit: cartItem.unit,
                cost: null,
                reference: `POS Sale - ${currentTransactionId}`,
                date: firebase.firestore.FieldValue.serverTimestamp(),
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
        }

        // Create transaction record
        batch.set(transactionRef, {
            transactionId: currentTransactionId,
            items: items,
            totalAmount: totalAmountCalc,
            totalBoardFeet: totalBoardFeet,
            amountReceived: amountReceived,
            change: amountReceived - totalAmountCalc,
            date: firebase.firestore.FieldValue.serverTimestamp(),
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        await batch.commit();

        const change = amountReceived - totalAmountCalc;

        // Hide loading spinner
        if (loadingSpinner) {
            loadingSpinner.style.display = 'none';
        }

        // Show receipt with transaction details (in same calculator UI)
        showTransactionReceipt({
            transactionId: currentTransactionId,
            items: items,
            totalAmount: totalAmountCalc,
            totalBoardFeet: totalBoardFeet,
            amountReceived: amountReceived,
            change: change,
            date: new Date()
        });

        // Reset carts
        currentCart = [];
        pendingCart = [];
        updateCartDisplay();
        updatePendingDisplay();

        // Don't hide calculator - receipt is shown in it

        // Generate new transaction ID and update display
        currentTransactionId = 'TXN-' + Date.now();
        const transactionNumberEl = document.getElementById('transaction-number');
        const transactionDateEl = document.getElementById('transaction-date');

        if (transactionNumberEl) {
            transactionNumberEl.textContent = currentTransactionId.substring(4);
        }

        if (transactionDateEl) {
            const now = new Date();
            transactionDateEl.textContent = now.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        }

        // Reload items to update stock (this will reload actual stocks and update display)
        await loadItemsForPOSList();

        // If on transactions page, reload it to show new transaction
        if (document.getElementById('transactions-page').classList.contains('active')) {
            await loadTransactionsPage();
        }
    } catch (error) {
        console.error('Error during checkout:', error);

        // Hide loading spinner on error
        if (loadingSpinner) {
            loadingSpinner.style.display = 'none';
        }

        // Re-enable buttons
        if (calcBody) {
            const allButtons = calcBody.querySelectorAll('button');
            allButtons.forEach(btn => {
                if (btn.id !== 'complete-payment-btn' || parseFloat(calculatorAmount) >= totalAmount) {
                    btn.disabled = false;
                }
            });
        }

        alert('Error during checkout: ' + error.message);
    }
}

// Set up checkout button
function setupCheckoutButton() {
    const checkoutBtn = document.getElementById('checkout-btn');
    if (checkoutBtn) {
        // Add event listener (onclick handler in HTML is backup)
        checkoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            handleCheckoutClick();
        });
    } else {
        console.error('checkout-btn not found');
    }
}

// Set up payment calculator event listeners
function setupPaymentCalculator() {
    const completeBtn = document.getElementById('complete-payment-btn');
    const cancelBtn = document.getElementById('cancel-payment-btn');
    const closeReceiptBtn = document.getElementById('close-receipt-btn');

    if (completeBtn) {
        completeBtn.addEventListener('click', processPayment);
    }

    if (cancelBtn) {
        cancelBtn.addEventListener('click', hidePaymentCalculator);
    }

    if (closeReceiptBtn) {
        closeReceiptBtn.addEventListener('click', closeReceipt);
    }
}

// Keyboard event handler for calculator
function setupCalculatorKeyboard() {
    // Remove existing handler if any
    removeCalculatorKeyboard();

    calculatorKeyboardHandler = (e) => {
        const paymentCalc = document.getElementById('payment-calculator');
        if (!paymentCalc || paymentCalc.style.display === 'none') {
            return; // Calculator not visible
        }

        // Check e.code first for numpad keys (more reliable)
        const code = e.code;
        const key = e.key;

        // Numpad keys - check code first
        if (code.startsWith('Numpad')) {
            e.preventDefault();
            const numpadKey = code.replace('Numpad', '');
            if (numpadKey === 'Decimal') {
                calculatorInput('.');
            } else if (numpadKey === 'Enter') {
                calculatorEnter();
            } else if (numpadKey === 'Add' || numpadKey === 'Subtract' || numpadKey === 'Multiply' || numpadKey === 'Divide') {
                // Ignore numpad operators
                return;
            } else if (numpadKey >= '0' && numpadKey <= '9') {
                calculatorInput(numpadKey);
            }
            return;
        }

        // Regular number keys (0-9) - only if not from numpad
        if (key >= '0' && key <= '9' && !code.startsWith('Numpad')) {
            e.preventDefault();
            calculatorInput(key);
            return;
        }

        // Decimal point (both regular and numpad)
        if (key === '.' || key === ',' || code === 'NumpadDecimal') {
            e.preventDefault();
            calculatorInput('.');
            return;
        }

        // Enter key (both regular and numpad)
        if (key === 'Enter' || code === 'NumpadEnter') {
            e.preventDefault();
            calculatorEnter();
            return;
        }

        // Delete/Backspace
        if (key === 'Backspace' || key === 'Delete') {
            e.preventDefault();
            calculatorDelete();
            return;
        }

        // Escape key to clear
        if (key === 'Escape') {
            e.preventDefault();
            calculatorClear();
            return;
        }
    };

    document.addEventListener('keydown', calculatorKeyboardHandler);
}

function removeCalculatorKeyboard() {
    if (calculatorKeyboardHandler) {
        document.removeEventListener('keydown', calculatorKeyboardHandler);
        calculatorKeyboardHandler = null;
    }
}

// Search items
document.getElementById('pos-item-search').addEventListener('input', () => {
    filterPOSItems();
});

// Filter items by type
document.getElementById('pos-item-type-filter').addEventListener('change', () => {
    loadItemsForPOS();
});

// Combined filter function
function filterPOSItems() {
    const searchTerm = document.getElementById('pos-item-search').value.toLowerCase().trim();
    const cards = document.querySelectorAll('.item-card');

    if (!searchTerm) {
        // Show all items if search is empty
        cards.forEach(card => {
            card.style.display = 'block';
        });
        return;
    }

    cards.forEach(card => {
        const itemCode = card.getAttribute('data-item-code') || '';
        // Also check the visible code text (without SAHIG badge)
        const codeElement = card.querySelector('.item-code');
        const codeText = codeElement ? codeElement.textContent.replace('SAHIG', '').toLowerCase().trim() : '';

        if (itemCode.includes(searchTerm) || codeText.includes(searchTerm)) {
            card.style.display = 'block';
        } else {
            card.style.display = 'none';
        }
    });
}

// ============================================
// TRANSACTIONS HISTORY
// ============================================

// Transaction Pagination State
var currentTransactionsPage = 1;
var allTransactions = [];
var currentItemsSoldPage = 1;
var allItemsSold = [];
var TRANSACTIONS_PER_PAGE = 10;

// Load transactions page
async function loadTransactionsPage() {
    // Set up date filter listener
    const transFilter = document.getElementById('transaction-date-filter');
    if (transFilter) {
        // Remove existing listener to avoid duplicates
        transFilter.removeEventListener('input', loadTransactions);
        transFilter.addEventListener('input', loadTransactions);
    }

    await loadTransactions();
}

// Load all transactions
async function loadTransactions() {
    try {
        let query = db.collection('transactions').orderBy('date', 'desc').limit(200);

        const dateFilter = document.getElementById('transaction-date-filter')?.value;
        if (dateFilter) {
            const startDate = new Date(dateFilter);
            startDate.setHours(0, 0, 0, 0);
            const endDate = new Date(dateFilter);
            endDate.setHours(23, 59, 59, 999);

            query = db.collection('transactions')
                .where('date', '>=', firebase.firestore.Timestamp.fromDate(startDate))
                .where('date', '<=', firebase.firestore.Timestamp.fromDate(endDate))
                .orderBy('date', 'desc');
        }

        const snapshot = await query.get();
        const tbody = document.getElementById('transactions-list');
        const summaryDiv = document.getElementById('transaction-summary');

        if (snapshot.empty) {
            tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No transactions found</td></tr>';
            document.getElementById('transactions-pagination').innerHTML = '';
            summaryDiv.style.display = 'none';
            allTransactions = [];
            allItemsSold = [];
            return;
        }

        let totalSales = 0;
        let totalBoardFeet = 0;
        let totalTransactionsCount = 0;
        const itemsSoldMap = {};
        allTransactions = [];

        snapshot.docs.forEach(doc => {
            const transaction = doc.data();
            const date = transaction.date.toDate();
            totalSales += transaction.totalAmount || 0;
            totalBoardFeet += transaction.totalBoardFeet || 0;
            totalTransactionsCount++;

            // Count items sold
            transaction.items.forEach(item => {
                if (!itemsSoldMap[item.code]) {
                    itemsSoldMap[item.code] = {
                        code: item.code,
                        quantity: 0,
                        unit: item.unit,
                        amount: 0
                    };
                }
                itemsSoldMap[item.code].quantity += item.quantity;
                itemsSoldMap[item.code].amount += item.subtotal;
            });

            // Format items list
            const itemsList = transaction.items.map(item =>
                `${item.code}: ${item.quantity} ${item.unit} (${utils.formatCurrency(item.subtotal)})`
            ).join('<br>');

            const totalQuantity = transaction.items.reduce((sum, item) => sum + item.quantity, 0);

            allTransactions.push({
                id: transaction.transactionId || 'N/A',
                date: date,
                itemsList: itemsList,
                totalQuantity: totalQuantity,
                totalBoardFeet: transaction.totalBoardFeet || 0,
                totalAmount: transaction.totalAmount || 0
            });
        });

        // Prepare Items Sold Array
        allItemsSold = Object.values(itemsSoldMap).sort((a, b) => b.amount - a.amount);

        // Reset Pages
        currentTransactionsPage = 1;
        currentItemsSoldPage = 1;

        // Render Transactions List
        renderTransactionsPage();

        // Show summary structure
        summaryDiv.style.display = 'block';
        summaryDiv.innerHTML = `
            <div class="report-section">
                <h3>${dateFilter ? `Transactions for ${new Date(dateFilter).toLocaleDateString()}` : 'All Transactions Summary'}</h3>
                <div class="report-stat">
                    <span class="report-stat-label">Total Transactions</span>
                    <span class="report-stat-value">${totalTransactionsCount}</span>
                </div>
                <div class="report-stat">
                    <span class="report-stat-label">Total Sales</span>
                    <span class="report-stat-value">${utils.formatCurrency(totalSales)}</span>
                </div>
                <div class="report-stat">
                    <span class="report-stat-label">Total Board Feet Sold</span>
                    <span class="report-stat-value">${totalBoardFeet.toFixed(2)} bdft</span>
                </div>
            </div>
            
            <div class="report-section">
                <h3>Items Sold Summary</h3>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Item Code</th>
                            <th>Total Quantity</th>
                            <th>Unit</th>
                            <th>Total Amount</th>
                        </tr>
                    </thead>
                    <tbody id="items-sold-list">
                        <!-- Items populated by JS -->
                    </tbody>
                </table>
                <div class="pagination-container" id="items-sold-pagination"></div>
            </div>
        `;

        // Render Items Sold List
        renderItemsSoldPage();

    } catch (error) {
        console.error('Error loading transactions:', error);
        document.getElementById('transactions-list').innerHTML =
            '<tr><td colspan="6" class="empty-state">Error loading transactions</td></tr>';
    }
}

// Render Transactions Page
function renderTransactionsPage() {
    const tbody = document.getElementById('transactions-list');
    const paginationContainer = document.getElementById('transactions-pagination');

    if (!tbody || !paginationContainer) return;

    if (allTransactions.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No transactions found</td></tr>';
        paginationContainer.innerHTML = '';
        return;
    }

    const totalPages = Math.ceil(allTransactions.length / TRANSACTIONS_PER_PAGE);
    const startIndex = (currentTransactionsPage - 1) * TRANSACTIONS_PER_PAGE;
    const endIndex = startIndex + TRANSACTIONS_PER_PAGE;
    const pageTransactions = allTransactions.slice(startIndex, endIndex);

    tbody.innerHTML = pageTransactions.map(t => `
        <tr>
            <td><strong>${t.id}</strong></td>
            <td>${utils.formatDate(t.date)}</td>
            <td style="text-align: left; max-width: 300px;">
                <div style="font-size: 0.9rem;">${t.itemsList}</div>
            </td>
            <td>${t.totalQuantity.toFixed(2)}</td>
            <td>${t.totalBoardFeet.toFixed(2)} bdft</td>
            <td><strong>${utils.formatCurrency(t.totalAmount)}</strong></td>
        </tr>
    `).join('');

    renderPaginationControls(paginationContainer, currentTransactionsPage, totalPages, 'goToTransactionsPage', allTransactions.length);
}

// Render Items Sold Page
function renderItemsSoldPage() {
    const tbody = document.getElementById('items-sold-list');
    const paginationContainer = document.getElementById('items-sold-pagination');

    if (!tbody || !paginationContainer) return;

    if (allItemsSold.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="empty-state">No items sold</td></tr>';
        paginationContainer.innerHTML = '';
        return;
    }

    const totalPages = Math.ceil(allItemsSold.length / TRANSACTIONS_PER_PAGE);
    const startIndex = (currentItemsSoldPage - 1) * TRANSACTIONS_PER_PAGE;
    const endIndex = startIndex + TRANSACTIONS_PER_PAGE;
    const pageItems = allItemsSold.slice(startIndex, endIndex);

    tbody.innerHTML = pageItems.map(item => `
        <tr>
            <td>${item.code}</td>
            <td>${item.quantity.toFixed(2)}</td>
            <td>${item.unit}</td>
            <td>${utils.formatCurrency(item.amount)}</td>
        </tr>
    `).join('');

    renderPaginationControls(paginationContainer, currentItemsSoldPage, totalPages, 'goToItemsSoldPage', allItemsSold.length);
}

// Generic Pagination Control Renderer
function renderPaginationControls(container, currentPage, totalPages, pageFunction, totalEntries) {
    if (totalPages <= 1) {
        container.innerHTML = '';
        return;
    }

    let paginationHTML = '<div class="pagination">';

    // Previous button
    if (currentPage > 1) {
        paginationHTML += `<button class="pagination-btn" onclick="${pageFunction}(${currentPage - 1})">Previous</button>`;
    } else {
        paginationHTML += `<button class="pagination-btn" disabled>Previous</button>`;
    }

    // Page numbers
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= currentPage - 2 && i <= currentPage + 2)) {
            if (i === currentPage) {
                paginationHTML += `<button class="pagination-btn active">${i}</button>`;
            } else {
                paginationHTML += `<button class="pagination-btn" onclick="${pageFunction}(${i})">${i}</button>`;
            }
        } else if (i === currentPage - 3 || i === currentPage + 3) {
            paginationHTML += `<span class="pagination-ellipsis">...</span>`;
        }
    }

    // Next button
    if (currentPage < totalPages) {
        paginationHTML += `<button class="pagination-btn" onclick="${pageFunction}(${currentPage + 1})">Next</button>`;
    } else {
        paginationHTML += `<button class="pagination-btn" disabled>Next</button>`;
    }

    paginationHTML += `</div>`;
    paginationHTML += `<div class="pagination-info">Page ${currentPage} of ${totalPages} (${totalEntries} total entries)</div>`;

    container.innerHTML = paginationHTML;
}

// Pagination Navigation Functions
function goToTransactionsPage(page) {
    const totalPages = Math.ceil(allTransactions.length / TRANSACTIONS_PER_PAGE);
    if (page >= 1 && page <= totalPages) {
        currentTransactionsPage = page;
        renderTransactionsPage();
    }
}

function goToItemsSoldPage(page) {
    const totalPages = Math.ceil(allItemsSold.length / TRANSACTIONS_PER_PAGE);
    if (page >= 1 && page <= totalPages) {
        currentItemsSoldPage = page;
        renderItemsSoldPage();
    }
}

// Make functions globally available
window.goToTransactionsPage = goToTransactionsPage;
window.goToItemsSoldPage = goToItemsSoldPage;

// Filter transactions automatically when date changes
const transFilter = document.getElementById('transaction-date-filter');
if (transFilter) {
    transFilter.addEventListener('input', loadTransactions);
}

// ============================================
// REPORTS
// ============================================

// Report tabs - setup event listeners
function setupReportTabs() {
    // Remove existing listeners by cloning and replacing elements
    const tabs = document.querySelectorAll('.report-tab');
    tabs.forEach(tab => {
        // Clone to remove old listeners
        const newTab = tab.cloneNode(true);
        tab.parentNode.replaceChild(newTab, tab);

        // Add new listener
        newTab.addEventListener('click', () => {
            document.querySelectorAll('.report-tab').forEach(t => t.classList.remove('active'));
            newTab.classList.add('active');

            const reportType = newTab.dataset.report;

            // Show/hide date controls
            const dateControl = document.getElementById('report-date')?.closest('.control-group');
            const weeklyControl = document.getElementById('weekly-controls');
            const monthlyControl = document.getElementById('monthly-controls');

            if (dateControl) dateControl.style.display = reportType === 'daily' ? 'block' : 'none';
            if (weeklyControl) weeklyControl.style.display = reportType === 'weekly' ? 'block' : 'none';
            if (monthlyControl) monthlyControl.style.display = reportType === 'monthly' ? 'block' : 'none';

            // Set default dates
            const today = new Date();
            if (reportType === 'daily') {
                const dateInput = document.getElementById('report-date');
                if (dateInput) dateInput.value = today.toISOString().split('T')[0];
            } else if (reportType === 'weekly') {
                const weekInput = document.getElementById('report-week');
                if (weekInput) {
                    const week = getWeekNumber(today);
                    weekInput.value = `${today.getFullYear()}-W${String(week).padStart(2, '0')}`;
                }
            } else if (reportType === 'monthly') {
                const monthInput = document.getElementById('report-month');
                if (monthInput) {
                    monthInput.value = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
                }
            }

            // Auto-generate report for the newly selected tab
            generateCurrentReport();
        });
    });
}

// Initialize report functionality when DOM is ready
function initializeReportSection() {
    setupReportTabs();
    setupGenerateReportButton();
    setupExportPdfButton();
    setupExportExcelButton();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeReportSection);
} else {
    initializeReportSection();
}

// Get week number
function getWeekNumber(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

// Generate report - setup event listener
function setupGenerateReportButton() {
    const generateReportBtn = document.getElementById('generate-report-btn');
    if (generateReportBtn) {
        // Remove existing listener by cloning
        const newBtn = generateReportBtn.cloneNode(true);
        generateReportBtn.parentNode.replaceChild(newBtn, generateReportBtn);
        newBtn.addEventListener('click', generateCurrentReport);
    }

    // Auto-generate on input change
    ['report-date', 'report-week', 'report-month'].forEach(id => {
        const input = document.getElementById(id);
        if (input) {
            // Remove old listeners to avoid multiple fires
            const newInput = input.cloneNode(true);
            input.parentNode.replaceChild(newInput, input);

            newInput.addEventListener('change', () => {
                console.log(`Report filter changed: ${id}`);
                generateCurrentReport();
            });
            // Also handle clearing
            newInput.addEventListener('input', (e) => {
                if (!e.target.value) generateCurrentReport();
            });
        }
    });
}

// Handle inventory filtering
function setupInventoryFilters() {
    const applyFilterBtn = document.getElementById('apply-filter-btn');
    if (applyFilterBtn) {
        applyFilterBtn.style.display = 'none'; // Hide the button since we use auto-filter
    }

    ['movement-type-filter', 'date-filter'].forEach(id => {
        const input = document.getElementById(id);
        if (input) {
            input.addEventListener('change', () => {
                console.log(`Inventory filter changed: ${id}`);
                loadInventoryMovements();
            });
            if (input.type === 'date') {
                input.addEventListener('input', (e) => {
                    if (!e.target.value) loadInventoryMovements();
                });
            }
        }
    });
}

// Helper to generate current active report
async function generateCurrentReport() {
    const activeTab = document.querySelector('.report-tab.active');
    if (!activeTab) return;

    const reportType = activeTab.dataset.report;
    const reportContent = document.getElementById('report-content');

    if (!reportContent) return;

    // Check if input has value before generating (except for maybe clearing? but usually we need a date)
    if (reportType === 'daily' && !document.getElementById('report-date').value) return;
    if (reportType === 'weekly' && !document.getElementById('report-week').value) return;
    if (reportType === 'monthly' && !document.getElementById('report-month').value) return;

    // Show loading state
    reportContent.innerHTML = '<p class="empty-state">Generating report... Please wait.</p>';

    try {
        if (reportType === 'daily') {
            await generateDailyReport();
        } else if (reportType === 'weekly') {
            await generateWeeklyReport();
        } else if (reportType === 'monthly') {
            await generateMonthlyReport();
        }
    } catch (error) {
        console.error('Error generating report:', error);
        reportContent.innerHTML = `<p class="empty-state" style="color: red;">Error generating report: ${error.message}</p>`;
    }
}

// Generate daily report
async function generateDailyReport() {
    const date = document.getElementById('report-date').value;
    if (!date) {
        alert('Please select a date');
        return;
    }

    const startDate = new Date(date);
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date(date);
    endDate.setHours(23, 59, 59, 999);

    try {
        const snapshot = await db.collection('transactions')
            .where('date', '>=', firebase.firestore.Timestamp.fromDate(startDate))
            .where('date', '<=', firebase.firestore.Timestamp.fromDate(endDate))
            .get();

        const items = await loadItems();
        const itemsMap = {};
        items.forEach(item => { itemsMap[item.id] = item; });

        let totalSales = 0;
        let totalBoardFeet = 0;
        const itemsSold = {};
        const transactionDetails = [];

        snapshot.forEach(doc => {
            const transaction = doc.data();
            const transactionDate = transaction.date.toDate();
            totalSales += transaction.totalAmount || 0;
            totalBoardFeet += transaction.totalBoardFeet || 0;

            // Store transaction details
            transactionDetails.push({
                id: transaction.transactionId,
                date: transactionDate,
                items: transaction.items,
                total: transaction.totalAmount,
                boardFeet: transaction.totalBoardFeet
            });

            transaction.items.forEach(item => {
                if (!itemsSold[item.itemId]) {
                    itemsSold[item.itemId] = {
                        code: item.code,
                        quantity: 0,
                        unit: item.unit,
                        amount: 0,
                        transactions: 0
                    };
                }
                itemsSold[item.itemId].quantity += item.quantity;
                itemsSold[item.itemId].amount += item.subtotal;
                itemsSold[item.itemId].transactions += 1;
            });
        });

        // Get stock levels
        const stocks = await getAllStocks();

        // Sort items sold by amount (descending)
        const sortedItemsSold = Object.values(itemsSold).sort((a, b) => b.amount - a.amount);

        const reportContent = document.getElementById('report-content');
        reportContent.innerHTML = `
            <div class="report-section">
                <h3>Daily Sales Report - ${new Date(date).toLocaleDateString()}</h3>
                <div class="report-stat">
                    <span class="report-stat-label">Total Sales</span>
                    <span class="report-stat-value">${utils.formatCurrency(totalSales)}</span>
                </div>
                <div class="report-stat">
                    <span class="report-stat-label">Total Board Feet Sold</span>
                    <span class="report-stat-value">${totalBoardFeet.toFixed(2)} bdft</span>
                </div>
                <div class="report-stat">
                    <span class="report-stat-label">Number of Transactions</span>
                    <span class="report-stat-value">${snapshot.size}</span>
                </div>
                <div class="report-stat">
                    <span class="report-stat-label">Total Items Sold</span>
                    <span class="report-stat-value">${sortedItemsSold.reduce((sum, item) => sum + item.quantity, 0).toFixed(2)}</span>
                </div>
            </div>
            
            <div class="report-section">
                <h3>Items Sold (${sortedItemsSold.length} different items)</h3>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Item Code</th>
                            <th>Quantity Sold</th>
                            <th>Unit</th>
                            <th>Total Amount</th>
                            <th>Times Sold</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${sortedItemsSold.map(item => `
                            <tr>
                                <td><strong>${item.code}</strong></td>
                                <td>${item.quantity.toFixed(2)}</td>
                                <td>${item.unit}</td>
                                <td>${utils.formatCurrency(item.amount)}</td>
                                <td>${item.transactions}</td>
                            </tr>
                        `).join('')}
                        ${sortedItemsSold.length === 0 ? '<tr><td colspan="5" class="empty-state">No items sold on this date</td></tr>' : ''}
                    </tbody>
                </table>
            </div>
            
            <div class="report-section">
                <h3>Transaction Details (${transactionDetails.length} transactions)</h3>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Transaction ID</th>
                            <th>Time</th>
                            <th>Items</th>
                            <th>Quantity</th>
                            <th>Board Feet</th>
                            <th>Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${transactionDetails.map(txn => {
            const itemsList = txn.items.map(item =>
                `${item.code}: ${item.quantity} ${item.unit}`
            ).join(', ');
            const totalQty = txn.items.reduce((sum, item) => sum + item.quantity, 0);
            return `
                                <tr>
                                    <td><strong>${txn.id}</strong></td>
                                    <td>${txn.date.toLocaleTimeString()}</td>
                                    <td style="text-align: left; max-width: 300px; font-size: 0.9rem;">${itemsList}</td>
                                    <td>${totalQty.toFixed(2)}</td>
                                    <td>${txn.boardFeet.toFixed(2)} bdft</td>
                                    <td><strong>${utils.formatCurrency(txn.total)}</strong></td>
                                </tr>
                            `;
        }).join('')}
                        ${transactionDetails.length === 0 ? '<tr><td colspan="6" class="empty-state">No transactions on this date</td></tr>' : ''}
                    </tbody>
                </table>
            </div>
            
            <div class="report-section">
                <h3>Current Stock Levels</h3>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Item Code</th>
                            <th>Stock</th>
                            <th>Unit</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${items.map(item => `
                            <tr>
                                <td>${item.code}</td>
                                <td>${(stocks[item.id] || 0).toFixed(2)}</td>
                                <td>${item.unitType === 'bundle' ? 'bundle' : 'piece'}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    } catch (error) {
        console.error('Error generating daily report:', error);
        alert('Error generating report: ' + error.message);
    }
}

// Generate weekly report
async function generateWeeklyReport() {
    const week = document.getElementById('report-week').value;
    if (!week) {
        alert('Please select a week');
        return;
    }

    const [year, weekNum] = week.split('-W');
    const startDate = getDateOfISOWeek(parseInt(year), parseInt(weekNum));
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 6);
    endDate.setHours(23, 59, 59, 999);

    await generatePeriodReport(startDate, endDate, 'Weekly');
}

// Generate monthly report
async function generateMonthlyReport() {
    const month = document.getElementById('report-month').value;
    if (!month) {
        alert('Please select a month');
        return;
    }

    const [year, monthNum] = month.split('-');
    const startDate = new Date(parseInt(year), parseInt(monthNum) - 1, 1);
    const endDate = new Date(parseInt(year), parseInt(monthNum), 0);
    endDate.setHours(23, 59, 59, 999);

    await generatePeriodReport(startDate, endDate, 'Monthly');
}

// Get date of ISO week
function getDateOfISOWeek(year, week) {
    const simple = new Date(year, 0, 1 + (week - 1) * 7);
    const dow = simple.getDay();
    const ISOweekStart = simple;
    if (dow <= 4)
        ISOweekStart.setDate(simple.getDate() - simple.getDay() + 1);
    else
        ISOweekStart.setDate(simple.getDate() + 8 - simple.getDay());
    return ISOweekStart;
}

// Generate period report (weekly/monthly)
async function generatePeriodReport(startDate, endDate, reportType) {
    try {
        // Get transactions
        const transactionsSnapshot = await db.collection('transactions')
            .where('date', '>=', firebase.firestore.Timestamp.fromDate(startDate))
            .where('date', '<=', firebase.firestore.Timestamp.fromDate(endDate))
            .get();

        // Get inventory movements
        const movementsSnapshot = await db.collection('inventoryMovements')
            .where('date', '>=', firebase.firestore.Timestamp.fromDate(startDate))
            .where('date', '<=', firebase.firestore.Timestamp.fromDate(endDate))
            .get();

        const items = await loadItems();
        const itemsMap = {};
        items.forEach(item => { itemsMap[item.id] = item; });

        let totalSales = 0;
        let totalBoardFeet = 0;
        let totalIn = 0;
        let totalOut = 0;
        const itemsSold = {};
        const itemsIn = {};
        const itemsOut = {};

        // For detailed breakdowns
        const dailyTotals = {};
        const weeklyTotals = {};

        const addToBreakdowns = (dateObj, delta) => {
            if (!dateObj || isNaN(dateObj.getTime())) return;

            const dayKey = dateObj.toISOString().split('T')[0];
            if (!dailyTotals[dayKey]) {
                dailyTotals[dayKey] = {
                    date: dateObj,
                    sales: 0,
                    boardFeet: 0,
                    stockIn: 0,
                    stockOut: 0
                };
            }

            const dayTotals = dailyTotals[dayKey];
            dayTotals.sales += delta.sales || 0;
            dayTotals.boardFeet += delta.boardFeet || 0;
            dayTotals.stockIn += delta.stockIn || 0;
            dayTotals.stockOut += delta.stockOut || 0;

            // Week in month: 1–5 (Day 1–7 = Week 1, etc.)
            const dayOfMonth = dateObj.getDate();
            const weekIndex = Math.floor((dayOfMonth - 1) / 7) + 1;

            if (!weeklyTotals[weekIndex]) {
                weeklyTotals[weekIndex] = {
                    weekIndex,
                    startDate: dateObj,
                    endDate: dateObj,
                    sales: 0,
                    boardFeet: 0,
                    stockIn: 0,
                    stockOut: 0
                };
            }

            const weekTotals = weeklyTotals[weekIndex];
            weekTotals.sales += delta.sales || 0;
            weekTotals.boardFeet += delta.boardFeet || 0;
            weekTotals.stockIn += delta.stockIn || 0;
            weekTotals.stockOut += delta.stockOut || 0;

            if (dateObj < weekTotals.startDate) weekTotals.startDate = dateObj;
            if (dateObj > weekTotals.endDate) weekTotals.endDate = dateObj;
        };

        // Process transactions
        transactionsSnapshot.forEach(doc => {
            const transaction = doc.data();
            const txnDate = transaction.date && transaction.date.toDate
                ? transaction.date.toDate()
                : new Date(transaction.date);

            const sales = transaction.totalAmount || 0;
            const boardFeet = transaction.totalBoardFeet || 0;

            totalSales += sales;
            totalBoardFeet += boardFeet;

            addToBreakdowns(txnDate, {
                sales,
                boardFeet,
                stockIn: 0,
                stockOut: 0
            });

            transaction.items.forEach(item => {
                if (!itemsSold[item.itemId]) {
                    itemsSold[item.itemId] = {
                        code: item.code,
                        quantity: 0,
                        amount: 0
                    };
                }
                itemsSold[item.itemId].quantity += item.quantity;
                itemsSold[item.itemId].amount += item.subtotal;
            });
        });

        // Process movements
        movementsSnapshot.forEach(doc => {
            const movement = doc.data();
            const item = itemsMap[movement.itemId];
            if (!item) return;

            const moveDate = movement.date && movement.date.toDate
                ? movement.date.toDate()
                : new Date(movement.date);

            if (movement.type === 'in') {
                totalIn += movement.quantity;
                if (!itemsIn[movement.itemId]) {
                    itemsIn[movement.itemId] = { code: item.code, quantity: 0 };
                }
                itemsIn[movement.itemId].quantity += movement.quantity;

                addToBreakdowns(moveDate, {
                    sales: 0,
                    boardFeet: 0,
                    stockIn: movement.quantity,
                    stockOut: 0
                });
            } else {
                totalOut += movement.quantity;
                if (!itemsOut[movement.itemId]) {
                    itemsOut[movement.itemId] = { code: item.code, quantity: 0 };
                }
                itemsOut[movement.itemId].quantity += movement.quantity;

                addToBreakdowns(moveDate, {
                    sales: 0,
                    boardFeet: 0,
                    stockIn: 0,
                    stockOut: movement.quantity
                });
            }
        });

        // Get beginning and ending stock
        const beginningStocks = {};
        const endingStocks = await getAllStocks();

        // Calculate beginning stocks (current - changes in period)
        for (const itemId in endingStocks) {
            let stockChange = 0;
            movementsSnapshot.forEach(doc => {
                const m = doc.data();
                if (m.itemId === itemId) {
                    if (m.type === 'in') stockChange += m.quantity;
                    else stockChange -= m.quantity;
                }
            });
            beginningStocks[itemId] = endingStocks[itemId] - stockChange;
        }

        // Top selling items
        const topSelling = Object.values(itemsSold).length > 0
            ? Object.values(itemsSold)
                .sort((a, b) => b.amount - a.amount)
                .slice(0, 10)
            : [];

        // Slow moving items (items with low or no sales)
        const itemIds = new Set(Object.keys(itemsSold));
        items.forEach(item => itemIds.add(item.id));
        const slowMoving = Array.from(itemIds)
            .filter(id => !itemsSold[id] || itemsSold[id].amount < 1000)
            .map(id => ({
                code: itemsMap[id]?.code || 'N/A',
                amount: itemsSold[id]?.amount || 0
            }))
            .sort((a, b) => a.amount - b.amount)
            .slice(0, 10);

        // Build breakdown section based on report type
        let breakdownSection = '';

        if (reportType === 'Weekly') {
            const sortedDays = Object.values(dailyTotals)
                .sort((a, b) => a.date - b.date);

            breakdownSection = `
            <div class="report-section">
                <h3>Daily Breakdown (Day 1, Day 2, ...)</h3>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Day</th>
                            <th>Date</th>
                            <th>Total Sales</th>
                            <th>Total Board Feet Sold</th>
                            <th>Stock IN</th>
                            <th>Stock OUT</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${sortedDays.length > 0 ? sortedDays.map((dayTotals, index) => `
                            <tr>
                                <td>Day ${index + 1}</td>
                                <td>${dayTotals.date.toLocaleDateString()}</td>
                                <td>${utils.formatCurrency(dayTotals.sales)}</td>
                                <td>${dayTotals.boardFeet.toFixed(2)} bdft</td>
                                <td>${dayTotals.stockIn.toFixed(2)}</td>
                                <td>${dayTotals.stockOut.toFixed(2)}</td>
                            </tr>
                        `).join('') : '<tr><td colspan="6" class="empty-state">No activity for this week</td></tr>'}
                    </tbody>
                </table>
            </div>
            `;
        } else if (reportType === 'Monthly') {
            const sortedWeeks = Object.values(weeklyTotals)
                .sort((a, b) => a.weekIndex - b.weekIndex);

            breakdownSection = `
            <div class="report-section">
                <h3>Weekly Breakdown (Week 1, Week 2, ...)</h3>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Week</th>
                            <th>Date Range</th>
                            <th>Total Sales</th>
                            <th>Total Board Feet Sold</th>
                            <th>Stock IN</th>
                            <th>Stock OUT</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${sortedWeeks.length > 0 ? sortedWeeks.map(weekTotals => `
                            <tr>
                                <td>Week ${weekTotals.weekIndex}</td>
                                <td>${weekTotals.startDate.toLocaleDateString()} - ${weekTotals.endDate.toLocaleDateString()}</td>
                                <td>${utils.formatCurrency(weekTotals.sales)}</td>
                                <td>${weekTotals.boardFeet.toFixed(2)} bdft</td>
                                <td>${weekTotals.stockIn.toFixed(2)}</td>
                                <td>${weekTotals.stockOut.toFixed(2)}</td>
                            </tr>
                        `).join('') : '<tr><td colspan="6" class="empty-state">No activity for this month</td></tr>'}
                    </tbody>
                </table>
            </div>
            `;
        }

        const reportContent = document.getElementById('report-content');
        reportContent.innerHTML = `
            <div class="report-section">
                <h3>${reportType} Report - ${startDate.toLocaleDateString()} to ${endDate.toLocaleDateString()}</h3>
                <div class="report-stat">
                    <span class="report-stat-label">Total Sales</span>
                    <span class="report-stat-value">${utils.formatCurrency(totalSales)}</span>
                </div>
                <div class="report-stat">
                    <span class="report-stat-label">Total Board Feet Sold</span>
                    <span class="report-stat-value">${totalBoardFeet.toFixed(2)} bdft</span>
                </div>
                <div class="report-stat">
                    <span class="report-stat-label">Stock IN</span>
                    <span class="report-stat-value">${totalIn.toFixed(2)}</span>
                </div>
                <div class="report-stat">
                    <span class="report-stat-label">Stock OUT</span>
                    <span class="report-stat-value">${totalOut.toFixed(2)}</span>
                </div>
            </div>
            
            ${breakdownSection}
            
            <div class="report-section">
                <h3>Top Selling Items</h3>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Item Code</th>
                            <th>Quantity</th>
                            <th>Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${topSelling.length > 0 ? topSelling.map(item => `
                            <tr>
                                <td>${item.code}</td>
                                <td>${item.quantity.toFixed(2)}</td>
                                <td>${utils.formatCurrency(item.amount)}</td>
                            </tr>
                        `).join('') : '<tr><td colspan="3" class="empty-state">No sales data for this period</td></tr>'}
                    </tbody>
                </table>
            </div>
            
            <div class="report-section">
                <h3>Inventory Summary</h3>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Item Code</th>
                            <th>Beginning Stock</th>
                            <th>IN</th>
                            <th>OUT</th>
                            <th>Ending Stock</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${items.map(item => `
                            <tr>
                                <td>${item.code}</td>
                                <td>${(beginningStocks[item.id] || 0).toFixed(2)}</td>
                                <td>${(itemsIn[item.id]?.quantity || 0).toFixed(2)}</td>
                                <td>${(itemsOut[item.id]?.quantity || 0).toFixed(2)}</td>
                                <td>${(endingStocks[item.id] || 0).toFixed(2)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    } catch (error) {
        console.error(`Error generating ${reportType.toLowerCase()} report:`, error);
        alert('Error generating report: ' + error.message);
    }
}

// Export PDF function - setup event listener
function setupExportPdfButton() {
    const exportPdfBtn = document.getElementById('export-pdf-btn');
    if (exportPdfBtn) {
        // Remove existing listener by cloning
        const newBtn = exportPdfBtn.cloneNode(true);
        exportPdfBtn.parentNode.replaceChild(newBtn, exportPdfBtn);

        newBtn.addEventListener('click', async () => {
            const reportContent = document.getElementById('report-content');
            if (!reportContent || reportContent.innerHTML.includes('empty-state') || reportContent.innerHTML.includes('Generating report')) {
                alert('Please generate a report first');
                return;
            }

            // Check if jsPDF is available
            if (typeof window.jspdf === 'undefined' && typeof window.jsPDF === 'undefined') {
                alert('PDF library not loaded. Please refresh the page and try again.');
                return;
            }

            try {
                // Get active report type and date
                const activeTab = document.querySelector('.report-tab.active');
                const reportType = activeTab ? activeTab.dataset.report : 'report';
                let dateRange = '';

                if (reportType === 'daily') {
                    const date = document.getElementById('report-date')?.value;
                    if (date) {
                        dateRange = new Date(date).toLocaleDateString();
                    }
                } else if (reportType === 'weekly') {
                    const week = document.getElementById('report-week')?.value;
                    if (week) {
                        dateRange = week;
                    }
                } else if (reportType === 'monthly') {
                    const month = document.getElementById('report-month')?.value;
                    if (month) {
                        dateRange = month;
                    }
                }

                // Get logo image and convert to data URL
                const logoImg = document.getElementById('logo-img');
                let logoDataUrl = null;

                if (logoImg) {
                    try {
                        // Wait for image to load if not already loaded
                        if (!logoImg.complete) {
                            await new Promise((resolve, reject) => {
                                logoImg.onload = resolve;
                                logoImg.onerror = reject;
                            });
                        }

                        if (logoImg.naturalWidth > 0) {
                            // Convert logo to data URL
                            const canvas = document.createElement('canvas');
                            const ctx = canvas.getContext('2d');
                            canvas.width = logoImg.naturalWidth;
                            canvas.height = logoImg.naturalHeight;
                            ctx.drawImage(logoImg, 0, 0);
                            logoDataUrl = canvas.toDataURL('image/jpeg', 0.9);
                        }
                    } catch (e) {
                        console.warn('Could not convert logo to data URL:', e);
                    }
                }

                // Create a temporary container for PDF generation with proper styling
                const tempContainer = document.createElement('div');
                tempContainer.style.position = 'absolute';
                tempContainer.style.left = '-9999px';
                tempContainer.style.top = '0';
                tempContainer.style.width = '794px'; // A4 width in pixels at 96 DPI
                tempContainer.style.padding = '40px';
                tempContainer.style.backgroundColor = 'white';
                tempContainer.style.fontFamily = "'Poppins', Arial, sans-serif";
                tempContainer.style.color = '#333';

                // Build PDF HTML with logo header
                let pdfHTML = `
                    <div style="text-align: center; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 2px solid #8b4513;">
                        ${logoDataUrl ? `<img src="${logoDataUrl}" style="max-width: 120px; max-height: 120px; margin-bottom: 15px; display: block; margin-left: auto; margin-right: auto;" />` : ''}
                        <h1 style="color: #8b4513; margin: 10px 0; font-size: 28px; font-weight: bold;">MJ WOOD</h1>
                        <p style="color: #666; margin: 5px 0; font-size: 14px; font-weight: 500;">Furniture Manufacturing</p>
                        <p style="color: #666; margin: 5px 0; font-size: 11px;">Duyong, Concepcion, San Simon, Pampanga</p>
                    </div>
                `;

                // Clone and style the report content
                const reportClone = reportContent.cloneNode(true);
                const reportSections = reportClone.querySelectorAll('.report-section');

                reportSections.forEach(section => {
                    // Style headings
                    const h3 = section.querySelector('h3');
                    if (h3) {
                        h3.style.color = '#8b4513';
                        h3.style.borderBottom = '2px solid #8b4513';
                        h3.style.paddingBottom = '10px';
                        h3.style.marginBottom = '15px';
                        h3.style.fontSize = '18px';
                    }

                    // Style stats
                    const stats = section.querySelectorAll('.report-stat');
                    stats.forEach(stat => {
                        stat.style.display = 'inline-block';
                        stat.style.margin = '10px 20px 10px 0';
                        stat.style.padding = '15px';
                        stat.style.background = '#f5f5f5';
                        stat.style.borderRadius = '8px';
                        stat.style.minWidth = '200px';
                    });

                    // Style tables
                    const tables = section.querySelectorAll('table');
                    tables.forEach(table => {
                        table.style.width = '100%';
                        table.style.borderCollapse = 'collapse';
                        table.style.marginTop = '15px';
                        table.style.fontSize = '12px';

                        const ths = table.querySelectorAll('th');
                        ths.forEach(th => {
                            th.style.background = '#8b4513';
                            th.style.color = 'white';
                            th.style.fontWeight = 'bold';
                            th.style.padding = '10px';
                            th.style.border = '1px solid #8b4513';
                        });

                        const tds = table.querySelectorAll('td');
                        tds.forEach((td, index) => {
                            td.style.padding = '8px';
                            td.style.border = '1px solid #ddd';
                            if (index % 2 === 0) {
                                td.style.background = '#f9f9f9';
                            }
                        });
                    });
                });

                pdfHTML += reportClone.innerHTML;
                tempContainer.innerHTML = pdfHTML;
                document.body.appendChild(tempContainer);

                // Prefer jsPDF autoTable when available so tables don't break badly across pages
                const { jsPDF } = window.jspdf || window;
                const pdf = new jsPDF('p', 'mm', 'a4');
                const hasAutoTable = pdf.autoTable || (jsPDF && jsPDF.API && jsPDF.API.autoTable);

                if (hasAutoTable) {
                    // Add logo/header similar to on-screen report
                    let currentY = 20;
                    if (logoDataUrl) {
                        pdf.addImage(logoDataUrl, 'JPEG', 15, 10, 25, 25);
                        currentY = 15;
                    }

                    pdf.setFontSize(16);
                    pdf.setTextColor(139, 69, 19);
                    pdf.text('MJ WOOD', 105, currentY + 5, { align: 'center' });
                    pdf.setFontSize(10);
                    pdf.setTextColor(102, 102, 102);
                    pdf.text('Furniture Manufacturing - Duyong, Concepcion, San Simon, Pampanga', 105, currentY + 11, { align: 'center' });

                    pdf.setDrawColor(139, 69, 19);
                    pdf.line(15, currentY + 15, 195, currentY + 15);

                    let y = currentY + 22;

                    // For each report section, print its title then its table via autoTable
                    const sections = tempContainer.querySelectorAll('.report-section');
                    sections.forEach((section, index) => {
                        const titleEl = section.querySelector('h3');
                        const title = titleEl ? titleEl.textContent : '';
                        const table = section.querySelector('table');

                        if (title) {
                            if (y > 260) {
                                pdf.addPage();
                                y = 20;
                            }
                            pdf.setFontSize(13);
                            pdf.setTextColor(139, 69, 19);
                            pdf.text(title, 15, y);
                            y += 5;
                        }

                        if (table) {
                            const finalY = pdf.lastAutoTable ? pdf.lastAutoTable.finalY + 10 : y + 3;
                            const startY = Math.max(finalY, y + 3);

                            pdf.autoTable({
                                html: table,
                                startY,
                                theme: 'grid',
                                headStyles: {
                                    fillColor: [139, 69, 19],
                                    textColor: 255,
                                    halign: 'center'
                                },
                                styles: {
                                    fontSize: 8,
                                    cellPadding: 2
                                },
                                bodyStyles: {
                                    valign: 'middle'
                                },
                                alternateRowStyles: {
                                    fillColor: [249, 249, 249]
                                },
                                didDrawPage: data => {
                                    // Re-draw header on new pages
                                    if (data.pageNumber > 1) {
                                        pdf.setFontSize(10);
                                        pdf.setTextColor(139, 69, 19);
                                        pdf.text('MJ WOOD - Report', 105, 10, { align: 'center' });
                                    }
                                }
                            });

                            y = pdf.lastAutoTable.finalY + 10;
                        } else {
                            // If section has no table (only stats), just add some text snapshot
                            const stats = Array.from(section.querySelectorAll('.report-stat')).map(stat => stat.textContent.trim());
                            if (stats.length > 0) {
                                if (y > 260) {
                                    pdf.addPage();
                                    y = 20;
                                }
                                pdf.setFontSize(9);
                                pdf.setTextColor(0, 0, 0);
                                stats.forEach(line => {
                                    pdf.text(line, 18, y);
                                    y += 4;
                                });
                                y += 4;
                            }
                        }

                        if (index < sections.length - 1) {
                            y += 4;
                        }
                    });

                    const fileName = `${reportType}_report_${dateRange.replace(/\//g, '-').replace(/\s/g, '_')}.pdf`;
                    pdf.save(fileName);
                } else if (typeof html2canvas !== 'undefined') {
                    // Fallback: use html2canvas snapshot (may break rows across pages)
                    const canvas = await html2canvas(tempContainer, {
                        scale: 2,
                        useCORS: true,
                        logging: false,
                        backgroundColor: '#ffffff',
                        width: tempContainer.offsetWidth,
                        height: tempContainer.scrollHeight
                    });

                    const imgData = canvas.toDataURL('image/png', 1.0);

                    const imgWidth = 210; // A4 width in mm
                    const pageHeight = 297; // A4 height in mm
                    const imgHeight = (canvas.height * imgWidth) / canvas.width;
                    let heightLeft = imgHeight;
                    let position = 0;

                    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
                    heightLeft -= pageHeight;

                    while (heightLeft > 0) {
                        position = heightLeft - imgHeight;
                        pdf.addPage();
                        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
                        heightLeft -= pageHeight;
                    }

                    const fileName = `${reportType}_report_${dateRange.replace(/\//g, '-').replace(/\s/g, '_')}.pdf`;
                    pdf.save(fileName);
                } else {
                    // Text-only fallback if neither autoTable nor html2canvas is available
                    pdf.setFontSize(16);
                    pdf.setTextColor(139, 69, 19);
                    const reportTitle = reportContent.querySelector('.report-section h3')?.textContent || `${reportType} Report`;
                    pdf.text(reportTitle, 105, 40, { align: 'center' });

                    pdf.setFontSize(10);
                    pdf.setTextColor(0, 0, 0);
                    pdf.text('For detailed report, please use the HTML export or view in browser.', 105, 50, { align: 'center' });

                    const fileName = `${reportType}_report_${dateRange.replace(/\//g, '-').replace(/\s/g, '_')}.pdf`;
                    pdf.save(fileName);
                }

                // Clean up
                document.body.removeChild(tempContainer);
            } catch (error) {
                console.error('Error generating PDF:', error);
                alert('Error generating PDF: ' + error.message);
            }
        });
    }
}

// Export Excel/CSV function - setup event listener
function setupExportExcelButton() {
    const exportExcelBtn = document.getElementById('export-excel-btn');
    if (exportExcelBtn) {
        // Remove existing listener by cloning
        const newBtn = exportExcelBtn.cloneNode(true);
        exportExcelBtn.parentNode.replaceChild(newBtn, exportExcelBtn);

        newBtn.addEventListener('click', () => {
            const reportContent = document.getElementById('report-content');
            if (!reportContent || reportContent.innerHTML.includes('empty-state') || reportContent.innerHTML.includes('Generating report')) {
                alert('Please generate a report first');
                return;
            }

            // Get active report type
            const activeTab = document.querySelector('.report-tab.active');
            if (!activeTab) {
                alert('No report type selected');
                return;
            }

            const reportType = activeTab.dataset.report;
            let dateRange = '';

            if (reportType === 'daily') {
                const date = document.getElementById('report-date')?.value;
                if (date) {
                    dateRange = new Date(date).toLocaleDateString();
                }
            } else if (reportType === 'weekly') {
                const week = document.getElementById('report-week')?.value;
                if (week) {
                    dateRange = week;
                }
            } else if (reportType === 'monthly') {
                const month = document.getElementById('report-month')?.value;
                if (month) {
                    dateRange = month;
                }
            }

            // Extract data from tables
            const tables = reportContent.querySelectorAll('table');
            let csvContent = `${reportType.toUpperCase()} REPORT - ${dateRange}\n\n`;

            tables.forEach((table, index) => {
                const sectionTitle = table.previousElementSibling?.textContent || `Section ${index + 1}`;
                csvContent += `${sectionTitle}\n`;

                // Get headers
                const headers = Array.from(table.querySelectorAll('thead th')).map(th => th.textContent.trim());
                csvContent += headers.join(',') + '\n';

                // Get rows
                const rows = table.querySelectorAll('tbody tr');
                rows.forEach(row => {
                    const cells = Array.from(row.querySelectorAll('td')).map(td => {
                        let text = td.textContent.trim();
                        // Escape commas and quotes
                        if (text.includes(',') || text.includes('"')) {
                            text = `"${text.replace(/"/g, '""')}"`;
                        }
                        return text;
                    });
                    csvContent += cells.join(',') + '\n';
                });

                csvContent += '\n';
            });

            // Create download link
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);
            link.setAttribute('download', `${reportType}_report_${dateRange.replace(/\//g, '-')}.csv`);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        });
    }
}

// ============================================
// MODAL MANAGEMENT
// ============================================

function openModal(modalId) {
    document.getElementById(modalId).classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
    if (modalId === 'item-modal') {
        document.getElementById('item-form').reset();
        currentEditingItemId = null;
        document.getElementById('bundle-group').style.display = 'none';
    } else if (modalId === 'movement-modal') {
        document.getElementById('movement-form').reset();
        document.getElementById('cost-group').style.display = 'none';
        document.getElementById('movement-date').value = utils.getCurrentDateTime();
    }
}

// Setup modal close buttons
function setupModalCloseButtons() {
    // Setup X close buttons
    document.querySelectorAll('.modal .close').forEach(btn => {
        // Remove existing listener by cloning
        const newBtn = btn.cloneNode(true);
        btn.parentNode.replaceChild(newBtn, btn);

        newBtn.addEventListener('click', () => {
            const modal = newBtn.closest('.modal');
            if (modal) {
                closeModal(modal.id);
            }
        });
    });

    // Setup cancel buttons
    const cancelItemBtn = document.getElementById('cancel-item-btn');
    if (cancelItemBtn) {
        const newCancelItemBtn = cancelItemBtn.cloneNode(true);
        cancelItemBtn.parentNode.replaceChild(newCancelItemBtn, cancelItemBtn);

        newCancelItemBtn.addEventListener('click', () => {
            closeModal('item-modal');
        });
    }

    const cancelMovementBtn = document.getElementById('cancel-movement-btn');
    if (cancelMovementBtn) {
        const newCancelMovementBtn = cancelMovementBtn.cloneNode(true);
        cancelMovementBtn.parentNode.replaceChild(newCancelMovementBtn, cancelMovementBtn);

        newCancelMovementBtn.addEventListener('click', () => {
            closeModal('movement-modal');
        });
    }
}

// Close modal on outside click
window.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal')) {
        closeModal(e.target.id);
    }
});

// Initialize modal close buttons when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupModalCloseButtons);
} else {
    setupModalCloseButtons();
}

// ============================================
// INITIALIZATION
// ============================================

// Setup add item and add movement buttons
function setupModalButtons() {
    const addItemBtn = document.getElementById('add-item-btn');
    if (addItemBtn) {
        // Remove existing listener by cloning
        const newAddItemBtn = addItemBtn.cloneNode(true);
        addItemBtn.parentNode.replaceChild(newAddItemBtn, addItemBtn);

        newAddItemBtn.addEventListener('click', () => {
            currentEditingItemId = null;
            const itemForm = document.getElementById('item-form');
            const bundleGroup = document.getElementById('bundle-group');

            if (itemForm) itemForm.reset();
            if (bundleGroup) bundleGroup.style.display = 'none';
            openModal('item-modal');
        });
    }

    const addMovementBtn = document.getElementById('add-movement-btn');
    if (addMovementBtn) {
        // Remove existing listener by cloning
        const newAddMovementBtn = addMovementBtn.cloneNode(true);
        addMovementBtn.parentNode.replaceChild(newAddMovementBtn, addMovementBtn);

        newAddMovementBtn.addEventListener('click', () => {
            const movementForm = document.getElementById('movement-form');
            const movementDate = document.getElementById('movement-date');

            if (movementForm) movementForm.reset();
            if (movementDate) movementDate.value = utils.getCurrentDateTime();

            loadItems().then(items => {
                const select = document.getElementById('movement-item');
                if (select) {
                    select.innerHTML = '<option value="">Select item...</option>' +
                        items.map(item => `<option value="${item.id}">${item.code}</option>`).join('');
                }
            }).catch(error => {
                console.error('Error loading items for movement:', error);
            });

            openModal('movement-modal');
        });
    }
}

// Initialize modal buttons when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupModalButtons);
} else {
    setupModalButtons();
}

document.getElementById('new-transaction-btn').addEventListener('click', () => {
    if (confirm('Start a new transaction? Current cart will be cleared.')) {
        loadPOSPage();
    }
});

// Pending items button handlers - set up after DOM is ready
function setupPendingButtons() {
    const addToPendingBtn = document.getElementById('add-to-pending-btn');
    const addAllToCartBtn = document.getElementById('add-all-to-cart-btn');

    if (addToPendingBtn) {
        addToPendingBtn.addEventListener('click', () => {
            addItemToPending();
        });
    } else {
        console.error('add-to-pending-btn not found');
    }

    if (addAllToCartBtn) {
        addAllToCartBtn.addEventListener('click', () => {
            addAllPendingToCart();
        });
    } else {
        console.error('add-all-to-cart-btn not found');
    }

    // Set up clear cart button
    const clearCartBtn = document.getElementById('clear-cart-btn');
    if (clearCartBtn) {
        // Add event listener (onclick handler in HTML is backup)
        clearCartBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            clearCart();
        });
    } else {
        console.error('clear-cart-btn not found');
    }
}


document.getElementById('apply-filter-btn').addEventListener('click', () => {
    loadInventoryMovements();
});

// Load reports page
function loadReportsPage() {
    // Set default dates when page loads
    const today = new Date();
    const dateInput = document.getElementById('report-date');
    const weekInput = document.getElementById('report-week');
    const monthInput = document.getElementById('report-month');

    if (dateInput) {
        dateInput.value = today.toISOString().split('T')[0];
    }

    // Set default week
    if (weekInput) {
        const week = getWeekNumber(today);
        weekInput.value = `${today.getFullYear()}-W${String(week).padStart(2, '0')}`;
    }

    // Set default month
    if (monthInput) {
        monthInput.value = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    }

    // Ensure correct controls are visible (daily is default)
    const dateControl = document.getElementById('report-date')?.closest('.control-group');
    const weeklyControl = document.getElementById('weekly-controls');
    const monthlyControl = document.getElementById('monthly-controls');

    if (dateControl) dateControl.style.display = 'block';
    if (weeklyControl) weeklyControl.style.display = 'none';
    if (monthlyControl) monthlyControl.style.display = 'none';

    // Clear any previous report content
    // Auto-generate current report on load
    generateCurrentReport();

    // Setup all report functionality
    setupReportTabs();
    setupGenerateReportButton();
    setupExportPdfButton();
    setupExportExcelButton();
}

// Set default dates
document.getElementById('report-date').value = new Date().toISOString().split('T')[0];
document.getElementById('movement-date').value = utils.getCurrentDateTime();
document.getElementById('transaction-date-filter').value = new Date().toISOString().split('T')[0];

// Setup POS search and filter event listeners
function setupPOSSearchAndFilter() {
    const searchInput = document.getElementById('pos-item-search');
    const searchBtn = document.getElementById('pos-search-btn');
    const typeFilter = document.getElementById('pos-item-type-filter');

    // Remove old listeners if they exist
    if (searchInput && posSearchInputHandler) {
        searchInput.removeEventListener('input', posSearchInputHandler);
        searchInput.removeEventListener('keypress', posSearchKeypressHandler);
    }
    if (searchBtn && posSearchBtnHandler) {
        searchBtn.removeEventListener('click', posSearchBtnHandler);
    }
    if (typeFilter && posTypeFilterHandler) {
        typeFilter.removeEventListener('change', posTypeFilterHandler);
    }

    // Create new handlers
    posSearchInputHandler = () => {
        renderPOSItems();
    };

    posSearchKeypressHandler = (e) => {
        if (e.key === 'Enter') {
            renderPOSItems();
        }
    };

    posSearchBtnHandler = () => {
        renderPOSItems();
    };

    posTypeFilterHandler = () => {
        renderPOSItems();
    };

    // Add new listeners
    if (searchInput) {
        searchInput.addEventListener('input', posSearchInputHandler);
        searchInput.addEventListener('keypress', posSearchKeypressHandler);
    }

    if (searchBtn) {
        searchBtn.addEventListener('click', posSearchBtnHandler);
    }

    if (typeFilter) {
        typeFilter.addEventListener('change', posTypeFilterHandler);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    // Set up button handlers first
    setupPendingButtons();
    setupCheckoutButton();
    setupPaymentCalculator();
    setupPOSSearchAndFilter();
    setupInventoryFilters();

    // Auto-filter transactions when date changes
    const transFilter = document.getElementById('transaction-date-filter');
    if (transFilter) {
        if (!transFilter.value) {
            transFilter.value = new Date().toISOString().split('T')[0];
        }
        transFilter.addEventListener('input', loadTransactions);
    }

    // Only load data if authenticated
    if (auth.isAuthenticated()) {
        // Wait a bit to ensure Firebase is initialized
        if (typeof db !== 'undefined' && db) {
            loadPOSPage();
        } else {
            // Retry after a short delay if Firebase isn't ready
            setTimeout(() => {
                if (typeof db !== 'undefined' && db) {
                    loadPOSPage();
                } else {
                    console.error('Firebase database not available');
                    const posList = document.getElementById('pos-item-list');
                    if (posList) posList.innerHTML = '<div class="item-list-placeholder">Error: Database not available. Please refresh the page.</div>';
                }
            }, 100);
        }

        // Ensure items load immediately when page boots
        setTimeout(() => {
            if (typeof db !== 'undefined' && db) {
                if (typeof loadItemsForPOSList === 'function') loadItemsForPOSList();
            }
        }, 500);
    }
});

