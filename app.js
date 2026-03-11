// Application State
const state = {
    cart: {}, // { 'item-101': 2, 'item-201': 1 }
    currentCategory: null // null means home view
};

// DOM Elements
const els = {
    viewCategories: document.getElementById('view-categories'),
    viewMenu: document.getElementById('view-menu'),
    viewCheckout: document.getElementById('view-checkout'),
    catGrid: document.getElementById('category-grid'),
    menuList: document.getElementById('menu-list'),
    backBtn: document.getElementById('back-btn'),
    currCatTitle: document.getElementById('current-category-title'),
    headerTitle: document.getElementById('header-title'),
    // Cart Elements
    checkoutBar: document.getElementById('checkout-bar'),
    cartBadge: document.getElementById('cart-badge'),
    cartTotalCount: document.getElementById('cart-total-count'),
    cartTotalAmount: document.getElementById('cart-total-amount'),
    btnCheckout: document.getElementById('btn-checkout'),
    cartIconBtn: document.getElementById('cart-icon-btn'),
    // Checkout View Elements
    checkoutItemsList: document.getElementById('checkout-items-list'),
    checkoutSummary: document.getElementById('checkout-summary'),
    emptyCheckoutMessage: document.getElementById('empty-checkout-message'),
    summarySubtotal: document.getElementById('summary-subtotal'),
    summaryTotal: document.getElementById('summary-total')
};

// --- Initialization ---
async function initApp() {
    renderSkeletonCategories();

    // Fetch data if needed
    if (typeof loadRestaurantData === 'function') {
        await loadRestaurantData();
    }

    renderCategories();
    setupEventListeners();
}

// --- Skeleton Renderers ---
function renderSkeletonCategories() {
    els.catGrid.innerHTML = `
        <div class="category-card skeleton-card">
            <div class="skeleton-icon skeleton-dish-anim">
                <i class="fas fa-utensils"></i>
            </div>
            <div class="skeleton-text title"></div>
            <div class="skeleton-text subtitle"></div>
            <p style="color: var(--text-muted); font-size: 0.75rem; margin-top: 5px; font-weight: 500;">Loading...</p>
        </div>
        <div class="category-card skeleton-card">
            <div class="skeleton-icon skeleton-dish-anim" style="animation-delay: 0.2s;">
                <i class="fas fa-utensils"></i>
            </div>
            <div class="skeleton-text title"></div>
            <div class="skeleton-text subtitle"></div>
            <p style="color: var(--text-muted); font-size: 0.75rem; margin-top: 5px; font-weight: 500;">Loading...</p>
        </div>
    `;
}

function renderSkeletonItems() {
    els.menuList.innerHTML = `
        <div class="menu-item-card skeleton-card">
            <div class="item-content" style="width: 100%;">
                <div class="skeleton-text title"></div>
                <div class="skeleton-text desc" style="width: 80%;"></div>
                <div class="skeleton-text desc" style="width: 60%;"></div>
                <div class="skeleton-text price" style="margin-top: 10px; width: 40px;"></div>
                <p style="color: var(--text-muted); font-size: 0.75rem; margin-top: 5px; font-weight: 500;">Loading...</p>
            </div>
            <div class="skeleton-img skeleton-dish-anim">
                <i class="fas fa-utensils"></i>
            </div>
        </div>
        <div class="menu-item-card skeleton-card">
            <div class="item-content" style="width: 100%;">
                <div class="skeleton-text title"></div>
                <div class="skeleton-text desc" style="width: 70%;"></div>
                <div class="skeleton-text desc" style="width: 50%;"></div>
                <div class="skeleton-text price" style="margin-top: 10px; width: 40px;"></div>
                <p style="color: var(--text-muted); font-size: 0.75rem; margin-top: 5px; font-weight: 500;">Loading...</p>
            </div>
            <div class="skeleton-img skeleton-dish-anim" style="animation-delay: 0.2s;">
                <i class="fas fa-utensils"></i>
            </div>
        </div>
    `;
}

// --- Rendering Views ---
function renderCategories() {
    els.catGrid.innerHTML = '';

    if (!restaurantData || !restaurantData.categories || restaurantData.categories.length === 0) {
        renderSkeletonCategories();
        return;
    }

    restaurantData.categories.forEach(cat => {
        const card = document.createElement('div');
        card.className = 'category-card';
        card.onclick = () => openCategory(cat.id);

        card.innerHTML = `
            <div class="cat-icon-wrap" style="background-color: ${cat.color}; color: ${cat.iconColor}">
                <i class="${cat.icon}"></i>
            </div>
            <h3>${cat.name}</h3>
            <p>${cat.itemsCount} items</p>
        `;

        // Calculate items in category dynamically
        const itemsInCat = restaurantData.items.filter(i => i.categoryId === cat.id).length;
        card.querySelector('p').textContent = `${itemsInCat} Items`;

        els.catGrid.appendChild(card);
    });
}

async function openCategory(catId) {
    state.currentCategory = catId;
    const catData = restaurantData.categories.find(c => c.id === catId);

    els.currCatTitle.textContent = catData.name;
    els.headerTitle.textContent = catData.name;

    // Slide Views First so `menu-list` is visible for painting
    els.viewCategories.classList.replace('active-view', 'hidden-view');
    els.viewMenu.classList.replace('hidden-view', 'active-view');

    // Show Back Button
    els.backBtn.classList.remove('hidden');
    window.scrollTo(0, 0);

    renderMenuItems(catId);
}

function closeCategory() {
    state.currentCategory = null;
    els.headerTitle.textContent = 'Savor';

    // Slide Views back to Home
    els.viewMenu.classList.replace('active-view', 'hidden-view');
    els.viewCheckout.classList.replace('active-view', 'hidden-view');
    els.viewCategories.classList.replace('hidden-view', 'active-view');

    // Hide Back Button
    els.backBtn.classList.add('hidden');

    // Ensure checkout bar is visible if items exist
    updateCheckoutUI();
}

function renderMenuItems(catId) {
    els.menuList.innerHTML = '';
    const items = restaurantData.items.filter(i => i.categoryId === catId);

    if (items.length === 0) {
        renderSkeletonItems();
        return;
    }

    items.forEach(item => {
        const qty = state.cart[item.id] || 0;
        const card = document.createElement('div');
        card.className = 'menu-item-card';

        card.innerHTML = `
            <div class="item-content">
                <div class="item-header">
                    <h3>${item.name}</h3>
                    <p class="item-desc">${item.desc}</p>
                </div>
                <div class="item-footer">
                    <span class="item-price">$${item.price.toFixed(2)}</span>
                    
                    <div class="item-controls" id="controls-${item.id}">
                        <!-- Controls injected perfectly based on qty -->
                        ${renderControlsHTML(item.id, qty)}
                    </div>
                </div>
            </div>
            <div class="item-visual" style="background-image: url('${item.img}')"></div>
        `;

        els.menuList.appendChild(card);
    });
}

function renderControlsHTML(itemId, qty) {
    if (qty === 0) {
        return `<button class="btn-add" onclick="updateCart('${itemId}', 1)">Add</button>`;
    } else {
        return `
            <div class="qty-control">
                <button class="btn-qty" onclick="updateCart('${itemId}', -1)"><i class="fas fa-minus"></i></button>
                <span class="qty-display">${qty}</span>
                <button class="btn-qty" onclick="updateCart('${itemId}', 1)"><i class="fas fa-plus"></i></button>
            </div>
        `;
    }
}

// --- Cart Logic ---
function updateCart(itemId, change) {
    if (!state.cart[itemId]) state.cart[itemId] = 0;

    state.cart[itemId] += change;

    if (state.cart[itemId] <= 0) {
        delete state.cart[itemId];
    }

    // If currently viewing the category, update the UI button for this item
    if (state.currentCategory) {
        const controlsContainer = document.getElementById(`controls-${itemId}`);
        if (controlsContainer) {
            controlsContainer.innerHTML = renderControlsHTML(itemId, state.cart[itemId] || 0);
        }
    }

    updateCheckoutUI();
}

function updateCheckoutUI() {
    let totalItems = 0;
    let totalPrice = 0;

    Object.keys(state.cart).forEach(itemId => {
        const qty = state.cart[itemId];
        const itemData = restaurantData.items.find(i => i.id === itemId);
        totalItems += qty;
        totalPrice += (qty * itemData.price);
    });

    // Update Badge
    if (totalItems > 0) {
        els.cartBadge.textContent = totalItems;
        els.cartBadge.classList.remove('hidden');
        els.checkoutBar.classList.remove('hidden');
    } else {
        els.cartBadge.classList.add('hidden');
        els.checkoutBar.classList.add('hidden');
    }

    // Update Bar
    els.cartTotalCount.textContent = totalItems;
    els.cartTotalAmount.textContent = `$${totalPrice.toFixed(2)}`;

    // Re-render checkout if it's currently open
    if (els.viewCheckout.classList.contains('active-view')) {
        renderCheckoutView();
    }
}

// --- Checkout View Logic ---
function openCheckout() {
    state.currentCategory = null;
    els.headerTitle.textContent = 'Checkout';

    renderCheckoutView();

    // Slide Views
    els.viewCategories.classList.replace('active-view', 'hidden-view');
    els.viewMenu.classList.replace('active-view', 'hidden-view');
    els.viewCheckout.classList.replace('hidden-view', 'active-view');

    els.backBtn.classList.remove('hidden');
    els.checkoutBar.classList.add('hidden'); // Hide the floating bar when inside checkout
    window.scrollTo(0, 0);
}

function renderCheckoutView() {
    els.checkoutItemsList.innerHTML = '';
    const cartItemIds = Object.keys(state.cart);

    if (cartItemIds.length === 0) {
        els.checkoutSummary.classList.add('hidden');
        els.emptyCheckoutMessage.classList.remove('hidden');

        // Ensure totals are reset to 0 internally so the bottom checkout bar also reflects it if we navigate away
        els.summarySubtotal.textContent = `$0.00`;
        els.summaryTotal.textContent = `$0.00`;
        return;
    }

    els.checkoutSummary.classList.remove('hidden');
    els.emptyCheckoutMessage.classList.add('hidden');

    let subtotal = 0;

    cartItemIds.forEach(itemId => {
        const qty = state.cart[itemId];
        const item = restaurantData.items.find(i => i.id === itemId);
        const itemTotal = item.price * qty;
        subtotal += itemTotal;

        const card = document.createElement('div');
        card.className = 'checkout-item-card';
        card.innerHTML = `
            <div class="checkout-item-info">
                <div class="checkout-item-title">${item.name}</div>
                <div class="checkout-item-qty">Qty: ${qty} x $${item.price.toFixed(2)}</div>
            </div>
            <div class="item-controls" id="controls-checkout-${item.id}">
                ${renderControlsHTML(item.id, qty)}
            </div>
            <div class="checkout-item-price">$${itemTotal.toFixed(2)}</div>
        `;
        els.checkoutItemsList.appendChild(card);
    });

    // Calculate totals without tax
    const total = subtotal;

    // Update UI elements
    els.summarySubtotal.textContent = `$${subtotal.toFixed(2)}`;
    els.summaryTotal.textContent = `$${total.toFixed(2)}`;
}

// --- WhatsApp Checkout Logic ---
function submitWhatsAppOrder() {
    const phoneNumber = "917906023177";

    // Build the message
    let message = "*New Order from Savor QR Menu*\n\n";
    message += "---------------------------\n";

    let subtotal = 0;

    Object.keys(state.cart).forEach(itemId => {
        const qty = state.cart[itemId];
        const item = restaurantData.items.find(i => i.id === itemId);
        const itemTotal = item.price * qty;
        subtotal += itemTotal;

        message += `${qty}x ${item.name} - $${itemTotal.toFixed(2)}\n`;
    });

    message += "---------------------------\n";
    message += `*Total Amount:* $${subtotal.toFixed(2)}\n\n`;
    message += "Thank you!";

    // Encode for URL
    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;

    // Open WhatsApp
    window.open(whatsappUrl, '_blank');
}

// --- Event Listeners ---
function setupEventListeners() {
    els.backBtn.addEventListener('click', closeCategory);
    els.btnCheckout.addEventListener('click', openCheckout);
    els.cartIconBtn.addEventListener('click', openCheckout);
}

// Bootstrap
document.addEventListener('DOMContentLoaded', initApp);
