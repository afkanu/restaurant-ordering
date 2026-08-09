// ===== Restaurant Ordering System - Main App =====

const App = (function() {
  // ===== State =====
  let state = {
    config: null,
    cart: [],
    currentCategory: null,
    isCartOpen: false,
    isCheckoutOpen: false,
    selectedPayment: 'esewa',
    orderData: null
  };

  // ===== DOM Elements =====
  const els = {
    cartBtn: null, cartSidebar: null, cartOverlay: null, cartClose: null,
    cartItems: null, cartCount: null, subtotal: null, tax: null, delivery: null, total: null,
    checkoutBtn: null, minOrderMsg: null, categoryTabs: null, menuGrid: null,
    checkoutModal: null, checkoutClose: null, checkoutForm: null, cancelCheckout: null,
    tableSelect: null, paymentOptions: null, successModal: null, closeSuccess: null,
    orderDetails: null, paymentModal: null, paymentContent: null,
    pageTitle: null, heroTitle: null, heroSubtitle: null, logo: null
  };

  // ===== Init =====
  async function init() {
    cacheElements();
    await loadConfig();
    renderConfig();
    renderCategories();
    renderMenu();
    renderTables();
    renderPaymentOptions();
    bindEvents();
    loadCartFromStorage();
    updateCartUI();
    handleUrlParams();
  }

  function handleUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const tableId = params.get('table');
    if (tableId && state.config) {
      const table = state.config.tables.find(t => t.id === tableId);
      if (table) {
        els.tableSelect.value = tableId;
        showToast(`Table selected: ${table.name}`, 'success');
      }
    }
    
    // Handle payment callbacks
    const paymentStatus = params.get('payment');
    const orderId = params.get('order');
    if (paymentStatus === 'success' && orderId) {
      showToast(`Payment successful! Order ${orderId} confirmed.`, 'success');
      // Clean URL
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (paymentStatus === 'failed' && orderId) {
      showToast(`Payment failed for order ${orderId}. Please try again.`, 'error');
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }

  function cacheElements() {
    els.cartBtn = document.getElementById('cartBtn');
    els.cartSidebar = document.getElementById('cartSidebar');
    els.cartOverlay = document.getElementById('cartOverlay');
    els.cartClose = document.getElementById('cartClose');
    els.cartItems = document.getElementById('cartItems');
    els.cartCount = document.getElementById('cartCount');
    els.subtotal = document.getElementById('subtotal');
    els.tax = document.getElementById('tax');
    els.delivery = document.getElementById('delivery');
    els.total = document.getElementById('total');
    els.checkoutBtn = document.getElementById('checkoutBtn');
    els.minOrderMsg = document.getElementById('minOrderMsg');
    els.categoryTabs = document.getElementById('categoryTabs');
    els.menuGrid = document.getElementById('menuGrid');
    els.checkoutModal = document.getElementById('checkoutModal');
    els.checkoutClose = document.getElementById('checkoutClose');
    els.checkoutForm = document.getElementById('checkoutForm');
    els.cancelCheckout = document.getElementById('cancelCheckout');
    els.tableSelect = document.getElementById('tableSelect');
    els.paymentOptions = document.getElementById('paymentOptions');
    els.successModal = document.getElementById('successModal');
    els.closeSuccess = document.getElementById('closeSuccess');
    els.orderDetails = document.getElementById('orderDetails');
    els.paymentModal = document.getElementById('paymentModal');
    els.paymentContent = document.getElementById('paymentContent');
    els.pageTitle = document.getElementById('pageTitle');
    els.heroTitle = document.getElementById('heroTitle');
    els.heroSubtitle = document.getElementById('heroSubtitle');
    els.logo = document.getElementById('logo');
  }

  // ===== Config & Data =====
  async function loadConfig() {
    try {
      const res = await fetch('/data.json');
      state.config = await res.json();
    } catch (e) {
      console.error('Failed to load config:', e);
      showToast('Failed to load menu data', 'error');
    }
  }

  function renderConfig() {
    const { restaurant } = state.config;
    document.title = els.pageTitle.textContent = restaurant.name;
    els.heroTitle.textContent = restaurant.tagline;
    els.logo.querySelector('.logo-text').textContent = restaurant.name;
  }

  // ===== Categories =====
  function renderCategories() {
    const { categories } = state.config;
    els.categoryTabs.innerHTML = categories.map((cat, i) => `
      <button class="category-tab ${i === 0 ? 'active' : ''}" data-category="${cat.id}" role="tab" aria-selected="${i === 0}">
        <span class="tab-icon">${cat.icon}</span> ${cat.name}
      </button>
    `).join('');
    state.currentCategory = categories[0]?.id;
  }

  // ===== Menu =====
  function renderMenu() {
    const { menu, categories } = state.config;
    const filtered = menu.filter(item => item.available && item.categoryId === state.currentCategory);
    const cat = categories.find(c => c.id === state.currentCategory);
    
    els.menuGrid.innerHTML = filtered.map(item => `
      <article class="menu-card ${!item.available ? 'unavailable' : ''}" data-id="${item.id}">
        <img class="menu-card-image" src="${item.image}" alt="${item.name}" loading="lazy">
        <div class="menu-card-content">
          <div class="menu-card-header">
            <h3 class="menu-card-name">${item.name}</h3>
            <span class="menu-card-price">${formatPrice(item.price)}</span>
          </div>
          <div class="menu-card-badges">
            ${item.veg ? '<span class="badge badge-veg">Veg</span>' : '<span class="badge badge-non-veg">Non-Veg</span>'}
            ${item.popular ? '<span class="badge badge-popular">Popular</span>' : ''}
          </div>
          <p class="menu-card-description">${item.description}</p>
          <div class="menu-card-footer">
            <div class="menu-card-qty" data-qty="0">
              <button class="qty-btn qty-decrease" aria-label="Decrease">−</button>
              <span class="qty-value">0</span>
              <button class="qty-btn qty-increase" aria-label="Increase">+</button>
            </div>
            <button class="add-btn" data-id="${item.id}" ${!item.available ? 'disabled' : ''}>
              <span>Add</span>
            </button>
          </div>
        </div>
      </article>
    `).join('');

    // Bind qty buttons
    document.querySelectorAll('.menu-card').forEach(card => {
      const id = card.dataset.id;
      const decreaseBtn = card.querySelector('.qty-decrease');
      const increaseBtn = card.querySelector('.qty-increase');
      const qtyEl = card.querySelector('.qty-value');
      const addBtn = card.querySelector('.add-btn');

      decreaseBtn.addEventListener('click', () => updateCardQty(card, id, -1));
      increaseBtn.addEventListener('click', () => updateCardQty(card, id, 1));
      addBtn.addEventListener('click', () => addToCartFromCard(card, id));
    });
  }

  function updateCardQty(card, id, delta) {
    const qtyEl = card.querySelector('.qty-value');
    let qty = parseInt(qtyEl.textContent) + delta;
    qty = Math.max(0, qty);
    qtyEl.textContent = qty;
    card.querySelector('.menu-card-qty').dataset.qty = qty;
    card.querySelector('.add-btn').disabled = qty === 0;
  }

  function addToCartFromCard(card, id) {
    const qty = parseInt(card.querySelector('.qty-value').textContent);
    if (qty > 0) {
      addToCart(id, qty);
      // Reset card qty
      card.querySelector('.qty-value').textContent = '0';
      card.querySelector('.menu-card-qty').dataset.qty = '0';
      card.querySelector('.add-btn').disabled = true;
      // Visual feedback
      const btn = card.querySelector('.add-btn');
      btn.classList.add('added');
      btn.innerHTML = '<span>✓ Added</span>';
      setTimeout(() => {
        btn.classList.remove('added');
        btn.innerHTML = '<span>Add</span>';
      }, 1500);
    }
  }

  // ===== Cart =====
  function addToCart(itemId, quantity = 1) {
    const item = state.config.menu.find(m => m.id === itemId);
    if (!item) return;

    const existing = state.cart.find(c => c.id === itemId);
    if (existing) {
      existing.qty += quantity;
    } else {
      state.cart.push({ ...item, qty: quantity });
    }
    saveCartToStorage();
    updateCartUI();
    showToast(`${item.name} added to cart`, 'success');
    openCart();
  }

  function updateCartQty(itemId, qty) {
    const item = state.cart.find(c => c.id === itemId);
    if (item) {
      item.qty = Math.max(0, qty);
      if (item.qty === 0) {
        state.cart = state.cart.filter(c => c.id !== itemId);
      }
      saveCartToStorage();
      updateCartUI();
    }
  }

  function removeFromCart(itemId) {
    state.cart = state.cart.filter(c => c.id !== itemId);
    saveCartToStorage();
    updateCartUI();
  }

  function getCartTotals() {
    const subtotal = state.cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const tax = Math.round(subtotal * (state.config.restaurant.taxPercent / 100));
    const delivery = state.cart.length > 0 ? state.config.restaurant.deliveryFee : 0;
    const total = subtotal + tax + delivery;
    return { subtotal, tax, delivery, total };
  }

  function updateCartUI() {
    const { subtotal, tax, delivery, total } = getCartTotals();
    const count = state.cart.reduce((sum, item) => sum + item.qty, 0);

    // Cart count badge
    els.cartCount.textContent = count;
    els.cartCount.dataset.count = count;

    // Cart items
    if (state.cart.length === 0) {
      els.cartItems.innerHTML = `
        <div class="cart-empty">
          <div class="cart-empty-icon">🛒</div>
          <p>Your cart is empty</p>
          <p style="font-size: 0.85rem; margin-top: 0.5rem;">Add items from the menu</p>
        </div>
      `;
    } else {
      els.cartItems.innerHTML = state.cart.map(item => `
        <div class="cart-item" data-id="${item.id}">
          <img class="cart-item-image" src="${item.image}" alt="${item.name}">
          <div class="cart-item-details">
            <div class="cart-item-name">${item.name}</div>
            <div class="cart-item-price">${formatPrice(item.price)} each</div>
            <div class="cart-item-controls">
              <div class="cart-item-qty">
                <button class="cart-qty-btn qty-decrease" aria-label="Decrease">−</button>
                <span class="cart-qty-value">${item.qty}</span>
                <button class="cart-qty-btn qty-increase" aria-label="Increase">+</button>
              </div>
              <button class="cart-item-remove" aria-label="Remove">Remove</button>
            </div>
          </div>
        </div>
      `).join('');

      // Bind cart item buttons
      document.querySelectorAll('.cart-item').forEach(el => {
        const id = el.dataset.id;
        el.querySelector('.qty-decrease').addEventListener('click', () => {
          const item = state.cart.find(c => c.id === id);
          updateCartQty(id, item.qty - 1);
        });
        el.querySelector('.qty-increase').addEventListener('click', () => {
          const item = state.cart.find(c => c.id === id);
          updateCartQty(id, item.qty + 1);
        });
        el.querySelector('.cart-item-remove').addEventListener('click', () => removeFromCart(id));
      });
    }

    // Summary
    els.subtotal.textContent = formatPrice(subtotal);
    els.tax.textContent = formatPrice(tax);
    els.delivery.textContent = formatPrice(delivery);
    els.total.textContent = formatPrice(total);

    // Checkout button
    const minOrder = state.config.restaurant.minimumOrder;
    const canCheckout = subtotal >= minOrder && state.cart.length > 0;
    els.checkoutBtn.disabled = !canCheckout;
    
    if (state.cart.length > 0 && subtotal < minOrder) {
      els.minOrderMsg.textContent = `Minimum order ${formatPrice(minOrder)} for delivery`;
      els.minOrderMsg.style.color = 'var(--warning)';
    } else {
      els.minOrderMsg.textContent = '';
    }
  }

  function openCart() {
    els.cartSidebar.classList.add('open');
    els.cartOverlay.classList.add('open');
    state.isCartOpen = true;
    document.body.style.overflow = 'hidden';
  }

  function closeCart() {
    els.cartSidebar.classList.remove('open');
    els.cartOverlay.classList.remove('open');
    state.isCartOpen = false;
    document.body.style.overflow = '';
  }

  function saveCartToStorage() {
    localStorage.setItem('restaurant_cart', JSON.stringify(state.cart));
  }

  function loadCartFromStorage() {
    const saved = localStorage.getItem('restaurant_cart');
    if (saved) {
      try { state.cart = JSON.parse(saved); } catch {}
    }
  }

  // ===== Tables =====
  function renderTables() {
    const { tables } = state.config;
    els.tableSelect.innerHTML = '<option value="">Select your table</option>' +
      tables.map(t => `<option value="${t.id}">${t.name} (${t.capacity} seats)</option>`).join('');
  }

  // ===== Payment Options =====
  function renderPaymentOptions() {
    const { paymentMethods } = state.config;
    els.paymentOptions.innerHTML = paymentMethods
      .filter(p => p.enabled)
      .map((p, i) => `
        <label class="payment-option ${i === 0 ? 'selected' : ''}">
          <input type="radio" name="payment" value="${p.id}" ${i === 0 ? 'checked' : ''}>
          <div class="payment-option-icon">${getPaymentIcon(p.id)}</div>
          <div class="payment-option-info">
            <div class="payment-option-name">${p.name}</div>
            <div class="payment-option-desc">${getPaymentDesc(p.id)}</div>
          </div>
          <div class="payment-option-check"></div>
        </label>
      `).join('');

    document.querySelectorAll('.payment-option input').forEach(input => {
      input.addEventListener('change', () => {
        state.selectedPayment = input.value;
        document.querySelectorAll('.payment-option').forEach(el => el.classList.remove('selected'));
        input.closest('.payment-option').classList.add('selected');
      });
    });
  }

  function getPaymentIcon(id) {
    const icons = { esewa: '💳', fonepay: '📱', cod: '💵' };
    return icons[id] || '💳';
  }

  function getPaymentDesc(id) {
    const descs = {
      esewa: 'Pay via eSewa digital wallet',
      fonepay: 'Pay via Fonepay QR/online',
      cod: 'Pay cash when order arrives'
    };
    return descs[id] || '';
  }

  // ===== Checkout Flow =====
  function openCheckout() {
    if (state.cart.length === 0) return;
    closeCart();
    els.checkoutModal.classList.add('open');
    state.isCheckoutOpen = true;
    document.body.style.overflow = 'hidden';
    // Reset form
    els.checkoutForm.reset();
    document.querySelector('.payment-option input[value="esewa"]').checked = true;
    state.selectedPayment = 'esewa';
    document.querySelectorAll('.payment-option').forEach(el => el.classList.remove('selected'));
    document.querySelector('.payment-option input[value="esewa"]').closest('.payment-option').classList.add('selected');
  }

  function closeCheckout() {
    els.checkoutModal.classList.remove('open');
    state.isCheckoutOpen = false;
    document.body.style.overflow = '';
  }

  async function handleCheckout(e) {
    e.preventDefault();
    const formData = new FormData(els.checkoutForm);
    const tableId = formData.get('table');
    const name = formData.get('name').trim();
    const phone = formData.get('phone').trim();
    const instructions = formData.get('instructions').trim();

    if (!tableId || !name || !phone) {
      showToast('Please fill all required fields', 'error');
      return;
    }

    const { subtotal, tax, delivery, total } = getCartTotals();
    const order = {
      id: 'ORD-' + Date.now().toString(36).toUpperCase(),
      tableId,
      customerName: name,
      customerPhone: phone,
      instructions,
      items: state.cart.map(item => ({ id: item.id, name: item.name, price: item.price, qty: item.qty })),
      subtotal, tax, delivery, total,
      paymentMethod: state.selectedPayment,
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    // Process payment
    await processPayment(order);
  }

  async function processPayment(order) {
    const method = state.config.paymentMethods.find(p => p.id === order.paymentMethod);
    
    if (!method) {
      showToast('Invalid payment method', 'error');
      return;
    }

    if (method.type === 'offline') {
      // COD - place order directly
      await placeOrder(order);
      return;
    }

    // Digital payment - show payment modal
    closeCheckout();
    els.paymentModal.classList.add('open');
    document.body.style.overflow = 'hidden';

    if (method.id === 'esewa') {
      await initEsewaPayment(order, method);
    } else if (method.id === 'fonepay') {
      await initFonepayPayment(order, method);
    }
  }

  async function initEsewaPayment(order, method) {
    els.paymentContent.innerHTML = `
      <div class="payment-instructions">
        <h4>eSewa Payment</h4>
        <p>You will be redirected to eSewa to complete payment of <strong>${formatPrice(order.total)}</strong>.</p>
      </div>
      <div class="payment-status" id="paymentStatus"></div>
      <button class="btn btn-primary btn-full" id="payEsewaBtn">Pay with eSewa</button>
      <button class="btn btn-secondary btn-full" style="margin-top: 1rem;" id="cancelPayment">Cancel</button>
    `;

    document.getElementById('payEsewaBtn').addEventListener('click', async () => {
      const btn = document.getElementById('payEsewaBtn');
      btn.classList.add('btn-loading');
      btn.disabled = true;

      try {
        const res = await fetch('/.netlify/functions/create-esewa-payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ order, config: method.config })
        });
        const data = await res.json();
        
        if (data.success && data.formHtml) {
          // Render eSewa form and auto-submit
          els.paymentContent.innerHTML = data.formHtml;
          document.getElementById('esewaForm').submit();
        } else {
          throw new Error(data.error || 'Failed to initiate payment');
        }
      } catch (err) {
        showPaymentStatus('error', 'Failed to initiate eSewa payment. Please try again.');
        btn.classList.remove('btn-loading');
        btn.disabled = false;
      }
    });

    document.getElementById('cancelPayment').addEventListener('click', closePaymentModal);
  }

  async function initFonepayPayment(order, method) {
    els.paymentContent.innerHTML = `
      <div class="payment-instructions">
        <h4>Fonepay Payment</h4>
        <p>Scan the QR code or click to pay <strong>${formatPrice(order.total)}</strong> via Fonepay.</p>
      </div>
      <div id="fonepayQr"></div>
      <div class="payment-status" id="paymentStatus"></div>
      <button class="btn btn-secondary btn-full" id="cancelPayment">Cancel</button>
    `;

    try {
      const res = await fetch('/.netlify/functions/create-fonepay-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order, config: method.config })
      });
      const data = await res.json();

      if (data.success && data.qrCode) {
        const qrDiv = document.getElementById('fonepayQr');
        qrDiv.innerHTML = `<img class="payment-qr" src="${data.qrCode}" alt="Fonepay QR">`;
        // Poll for payment status
        pollFonepayStatus(data.paymentId, order);
      } else {
        throw new Error(data.error || 'Failed to generate QR');
      }
    } catch (err) {
      showPaymentStatus('error', 'Failed to generate Fonepay QR. Please try again.');
    }

    document.getElementById('cancelPayment').addEventListener('click', closePaymentModal);
  }

  async function pollFonepayStatus(paymentId, order) {
    const statusEl = document.getElementById('paymentStatus');
    const maxAttempts = 30;
    let attempts = 0;

    const poll = async () => {
      try {
        const res = await fetch(`/.netlify/functions/check-fonepay-status?paymentId=${paymentId}`);
        const data = await res.json();
        
        if (data.status === 'SUCCESS') {
          showPaymentStatus('success', 'Payment successful! Placing your order...');
          await placeOrder(order);
        } else if (data.status === 'FAILED' || data.status === 'EXPIRED') {
          showPaymentStatus('error', 'Payment failed or expired. Please try again.');
        } else if (attempts < maxAttempts) {
          attempts++;
          showPaymentStatus('pending', `Waiting for payment... (${attempts}/${maxAttempts})`);
          setTimeout(poll, 3000);
        } else {
          showPaymentStatus('error', 'Payment timed out. Please try again.');
        }
      } catch (err) {
        if (attempts < maxAttempts) {
          attempts++;
          setTimeout(poll, 3000);
        }
      }
    };

    poll();
  }

  function showPaymentStatus(type, message) {
    const statusEl = document.getElementById('paymentStatus');
    statusEl.className = `payment-status show ${type}`;
    statusEl.textContent = message;
  }

  function closePaymentModal() {
    els.paymentModal.classList.remove('open');
    document.body.style.overflow = '';
    els.paymentContent.innerHTML = '';
  }

  async function placeOrder(order) {
    try {
      const res = await fetch('/.netlify/functions/place-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(order)
      });
      const data = await res.json();

      if (data.success) {
        closePaymentModal();
        showSuccessModal(order);
        clearCart();
      } else {
        throw new Error(data.error || 'Failed to place order');
      }
    } catch (err) {
      showPaymentStatus('error', 'Failed to place order. Please contact support.');
      console.error(err);
    }
  }

  function showSuccessModal(order) {
    els.orderDetails.innerHTML = `
      <div class="order-detail-row"><span class="order-detail-label">Order ID</span><span class="order-detail-value">${order.id}</span></div>
      <div class="order-detail-row"><span class="order-detail-label">Table</span><span class="order-detail-value">${order.tableId}</span></div>
      <div class="order-detail-row"><span class="order-detail-label">Total</span><span class="order-detail-value">${formatPrice(order.total)}</span></div>
      <div class="order-detail-row"><span class="order-detail-label">Payment</span><span class="order-detail-value">${order.paymentMethod === 'cod' ? 'Cash on Delivery' : order.paymentMethod.toUpperCase()}</span></div>
    `;
    els.successModal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeSuccessModal() {
    els.successModal.classList.remove('open');
    document.body.style.overflow = '';
  }

  function clearCart() {
    state.cart = [];
    saveCartToStorage();
    updateCartUI();
  }

  // ===== Utils =====
  function formatPrice(amount) {
    return `${state.config?.restaurant?.currencySymbol || 'Rs.'} ${amount.toLocaleString()}`;
  }

  function showToast(message, type = 'success') {
    const container = getToastContainer();
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icons = { success: '✅', error: '❌', warning: '⚠️' };
    toast.innerHTML = `
      <span class="toast-icon">${icons[type]}</span>
      <span class="toast-message">${message}</span>
      <button class="toast-close">&times;</button>
    `;
    toast.querySelector('.toast-close').addEventListener('click', () => toast.remove());
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
  }

  function getToastContainer() {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    return container;
  }

  // ===== Events =====
  function bindEvents() {
    // Cart
    els.cartBtn.addEventListener('click', openCart);
    els.cartClose.addEventListener('click', closeCart);
    els.cartOverlay.addEventListener('click', closeCart);

    // Checkout
    els.checkoutBtn.addEventListener('click', openCheckout);
    els.checkoutClose.addEventListener('click', closeCheckout);
    els.cancelCheckout.addEventListener('click', closeCheckout);
    els.checkoutForm.addEventListener('submit', handleCheckout);

    // Success
    els.closeSuccess.addEventListener('click', closeSuccessModal);

    // Category tabs
    els.categoryTabs.addEventListener('click', e => {
      const btn = e.target.closest('.category-tab');
      if (btn) {
        state.currentCategory = btn.dataset.category;
        document.querySelectorAll('.category-tab').forEach(t => t.classList.remove('active'));
        btn.classList.add('active');
        renderMenu();
      }
    });

    // Modal outside click
    document.querySelectorAll('.modal').forEach(modal => {
      modal.addEventListener('click', e => {
        if (e.target === modal) {
          if (modal.id === 'checkoutModal') closeCheckout();
          else if (modal.id === 'successModal') closeSuccessModal();
          else if (modal.id === 'paymentModal') closePaymentModal();
        }
      });
    });

    // Keyboard
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if (state.isCartOpen) closeCart();
        if (state.isCheckoutOpen) closeCheckout();
        if (els.successModal.classList.contains('open')) closeSuccessModal();
        if (els.paymentModal.classList.contains('open')) closePaymentModal();
      }
    });
  }

  // ===== Public API =====
  return { init };
})();

// ===== Initialize =====
document.addEventListener('DOMContentLoaded', () => App.init());