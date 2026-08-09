// ===== Admin Panel =====

const Admin = (function() {
  let state = {
    config: null,
    orders: [],
    currentSection: 'dashboard',
    authToken: null
  };

  const els = {
    loginScreen: null, loginForm: null, adminApp: null,
    navBtns: null, sections: null,
    // Dashboard
    statOrders: null, statRevenue: null, statMenuItems: null, statPending: null, recentOrdersTable: null,
    // Menu
    menuTable: null, addMenuItemBtn: null,
    // Orders
    ordersTable: null, orderStatusFilter: null,
    // Tables
    tablesGrid: null, addTableBtn: null,
    // Settings
    restaurantForm: null, paymentSettings: null, categoriesTable: null, addCategoryBtn: null, passwordForm: null,
    // Modals
    itemModal: null, itemForm: null, itemModalTitle: null, itemCategory: null, itemCancelBtn: null, itemModalClose: null,
    tableModal: null, tableForm: null, tableModalTitle: null, tableCancelBtn: null, tableModalClose: null,
    categoryModal: null, categoryForm: null, categoryModalTitle: null, categoryCancelBtn: null, categoryModalClose: null,
    orderDetailModal: null, orderDetailContent: null, orderDetailClose: null,
    qrModal: null, qrTableName: null, qrCodeImage: null, downloadQrBtn: null, qrModalClose: null,
    logoutBtn: null
  };

  async function init() {
    cacheElements();
    checkAuth();
    bindEvents();
  }

  function cacheElements() {
    els.loginScreen = document.getElementById('loginScreen');
    els.loginForm = document.getElementById('loginForm');
    els.adminApp = document.getElementById('adminApp');
    els.navBtns = document.querySelectorAll('.admin-nav-btn[data-section]');
    els.sections = document.querySelectorAll('.admin-section');
    
    els.statOrders = document.getElementById('statOrders');
    els.statRevenue = document.getElementById('statRevenue');
    els.statMenuItems = document.getElementById('statMenuItems');
    els.statPending = document.getElementById('statPending');
    els.recentOrdersTable = document.getElementById('recentOrdersTable');
    
    els.menuTable = document.getElementById('menuTable');
    els.addMenuItemBtn = document.getElementById('addMenuItemBtn');
    
    els.ordersTable = document.getElementById('ordersTable');
    els.orderStatusFilter = document.getElementById('orderStatusFilter');
    
    els.tablesGrid = document.getElementById('tablesGrid');
    els.addTableBtn = document.getElementById('addTableBtn');
    
    els.restaurantForm = document.getElementById('restaurantForm');
    els.paymentSettings = document.getElementById('paymentSettings');
    els.categoriesTable = document.getElementById('categoriesTable');
    els.addCategoryBtn = document.getElementById('addCategoryBtn');
    els.passwordForm = document.getElementById('passwordForm');
    
    els.itemModal = document.getElementById('itemModal');
    els.itemForm = document.getElementById('itemForm');
    els.itemModalTitle = document.getElementById('itemModalTitle');
    els.itemCategory = document.getElementById('itemCategory');
    els.itemCancelBtn = document.getElementById('itemCancelBtn');
    els.itemModalClose = document.getElementById('itemModalClose');
    
    els.tableModal = document.getElementById('tableModal');
    els.tableForm = document.getElementById('tableForm');
    els.tableModalTitle = document.getElementById('tableModalTitle');
    els.tableCancelBtn = document.getElementById('tableCancelBtn');
    els.tableModalClose = document.getElementById('tableModalClose');
    
    els.categoryModal = document.getElementById('categoryModal');
    els.categoryForm = document.getElementById('categoryForm');
    els.categoryModalTitle = document.getElementById('categoryModalTitle');
    els.categoryCancelBtn = document.getElementById('categoryCancelBtn');
    els.categoryModalClose = document.getElementById('categoryModalClose');
    
    els.orderDetailModal = document.getElementById('orderDetailModal');
    els.orderDetailContent = document.getElementById('orderDetailContent');
    els.orderDetailClose = document.getElementById('orderDetailClose');
    
    els.qrModal = document.getElementById('qrModal');
    els.qrTableName = document.getElementById('qrTableName');
    els.qrCodeImage = document.getElementById('qrCodeImage');
    els.downloadQrBtn = document.getElementById('downloadQrBtn');
    els.qrModalClose = document.getElementById('qrModalClose');
    
    els.logoutBtn = document.getElementById('logoutBtn');
  }

  // ===== Auth =====
  function checkAuth() {
    const token = localStorage.getItem('admin_token');
    if (token) {
      state.authToken = token;
      showAdminApp();
      loadAllData();
    } else {
      showLogin();
    }
  }

  function showLogin() {
    els.loginScreen.style.display = 'flex';
    els.adminApp.style.display = 'none';
  }

  function showAdminApp() {
    els.loginScreen.style.display = 'none';
    els.adminApp.style.display = 'block';
  }

  async function handleLogin(e) {
    e.preventDefault();
    const formData = new FormData(els.loginForm);
    const username = formData.get('username');
    const password = formData.get('password');

    try {
      const res = await fetch('/.netlify/functions/admin-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'login', username, password })
      });
      const data = await res.json();
      if (data.success) {
        state.authToken = data.token;
        localStorage.setItem('admin_token', data.token);
        showAdminApp();
        loadAllData();
        showToast('Welcome back!', 'success');
      } else {
        showToast(data.error || 'Invalid credentials', 'error');
      }
    } catch (err) {
      showToast('Login failed. Check connection.', 'error');
    }
  }

  function logout() {
    state.authToken = null;
    localStorage.removeItem('admin_token');
    showLogin();
    els.loginForm.reset();
  }

  // ===== Data Loading =====
  async function loadAllData() {
    try {
      const [configRes, ordersRes] = await Promise.all([
        fetch('/data.json'),
        fetch('/.netlify/functions/get-orders', { headers: authHeaders() })
      ]);
      state.config = await configRes.json();
      state.orders = await ordersRes.json();
      
      renderAll();
    } catch (err) {
      console.error('Failed to load data:', err);
      showToast('Failed to load data', 'error');
    }
  }

  function authHeaders() {
    return { 'Authorization': `Bearer ${state.authToken}` };
  }

  function renderAll() {
    renderDashboard();
    renderMenu();
    renderOrders();
    renderTables();
    renderSettings();
    populateCategorySelects();
  }

  // ===== Dashboard =====
  function renderDashboard() {
    const { config, orders } = state;
    const totalOrders = orders.length;
    const revenue = orders.filter(o => o.status !== 'cancelled').reduce((sum, o) => sum + o.total, 0);
    const menuItems = config.menu.length;
    const pending = orders.filter(o => ['pending', 'confirmed', 'preparing'].includes(o.status)).length;

    els.statOrders.textContent = totalOrders;
    els.statRevenue.textContent = formatPrice(revenue);
    els.statMenuItems.textContent = menuItems;
    els.statPending.textContent = pending;

    // Recent orders (last 5)
    const recent = orders.slice(0, 5);
    els.recentOrdersTable.innerHTML = recent.map(order => `
      <tr>
        <td><strong>${order.id}</strong></td>
        <td>${order.tableId}</td>
        <td>${order.customerName}</td>
        <td>${formatPrice(order.total)}</td>
        <td>${formatPayment(order.paymentMethod)}</td>
        <td><span class="admin-badge ${order.status}">${order.status}</span></td>
        <td>${formatDate(order.createdAt)}</td>
        <td><button class="admin-btn-icon view-order" data-id="${order.id}" title="View">👁</button></td>
      </tr>
    `).join('') || '<tr><td colspan="8" style="text-align:center;color:var(--text-muted);">No orders yet</td></tr>';

    document.querySelectorAll('.view-order').forEach(btn => {
      btn.addEventListener('click', () => showOrderDetail(btn.dataset.id));
    });
  }

  // ===== Menu =====
  function renderMenu() {
    const { menu, categories } = state.config;
    const catMap = Object.fromEntries(categories.map(c => [c.id, c.name]));
    
    els.menuTable.innerHTML = menu.map(item => `
      <tr>
        <td><img src="${item.image}" alt="" style="width:40px;height:40px;object-fit:cover;border-radius:4px;"></td>
        <td><strong>${item.name}</strong></td>
        <td>${catMap[item.categoryId] || item.categoryId}</td>
        <td>${formatPrice(item.price)}</td>
        <td><span class="admin-badge ${item.veg ? 'veg' : 'non-veg'}">${item.veg ? 'Veg' : 'Non-Veg'}</span></td>
        <td><span class="admin-badge ${item.popular ? 'active' : 'inactive'}">${item.popular ? 'Yes' : 'No'}</span></td>
        <td><span class="admin-badge ${item.available ? 'active' : 'inactive'}">${item.available ? 'Yes' : 'No'}</span></td>
        <td>
          <button class="admin-btn-icon edit-item" data-id="${item.id}" title="Edit">✏️</button>
          <button class="admin-btn-icon delete-item" data-id="${item.id}" title="Delete">🗑</button>
        </td>
      </tr>
    `).join('');

    document.querySelectorAll('.edit-item').forEach(btn => btn.addEventListener('click', () => openItemModal(btn.dataset.id)));
    document.querySelectorAll('.delete-item').forEach(btn => btn.addEventListener('click', () => deleteItem(btn.dataset.id)));
  }

  function populateCategorySelects() {
    const { categories } = state.config;
    const options = categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
    els.itemCategory.innerHTML = options;
  }

  function openItemModal(id = null) {
    const item = id ? state.config.menu.find(m => m.id === id) : null;
    els.itemModalTitle.textContent = item ? 'Edit Menu Item' : 'Add Menu Item';
    els.itemForm.reset();
    document.getElementById('itemId').value = item?.id || '';
    
    if (item) {
      els.itemForm.name.value = item.name;
      els.itemForm.description.value = item.description;
      els.itemForm.categoryId.value = item.categoryId;
      els.itemForm.price.value = item.price;
      els.itemForm.image.value = item.image;
      els.itemForm.veg.value = item.veg.toString();
      els.itemForm.popular.checked = item.popular;
      els.itemForm.available.checked = item.available;
    }
    openModal(els.itemModal);
  }

  async function handleItemSave(e) {
    e.preventDefault();
    const formData = new FormData(els.itemForm);
    const id = formData.get('id');
    const itemData = {
      name: formData.get('name'),
      description: formData.get('description'),
      categoryId: formData.get('categoryId'),
      price: parseInt(formData.get('price')),
      image: formData.get('image') || 'https://images.unsplash.com/photo-1614259062876-58375da3039e?w=400',
      veg: formData.get('veg') === 'true',
      popular: formData.get('popular') === 'on',
      available: formData.get('available') === 'on'
    };

    try {
      const res = await fetch('/.netlify/functions/save-menu-item', {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: id || null, item: itemData })
      });
      const data = await res.json();
      if (data.success) {
        closeModal(els.itemModal);
        await loadAllData();
        showToast(itemData.name + (id ? ' updated' : ' added'), 'success');
      } else throw new Error(data.error);
    } catch (err) {
      showToast('Failed to save: ' + err.message, 'error');
    }
  }

  async function deleteItem(id) {
    if (!confirm('Delete this menu item?')) return;
    try {
      const res = await fetch('/.netlify/functions/delete-menu-item', {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      const data = await res.json();
      if (data.success) {
        await loadAllData();
        showToast('Item deleted', 'success');
      } else throw new Error(data.error);
    } catch (err) {
      showToast('Failed to delete: ' + err.message, 'error');
    }
  }

  // ===== Orders =====
  function renderOrders() {
    const filter = els.orderStatusFilter.value;
    const filtered = filter ? state.orders.filter(o => o.status === filter) : state.orders;
    
    els.ordersTable.innerHTML = filtered.map(order => `
      <tr>
        <td><strong>${order.id}</strong></td>
        <td>${order.tableId}</td>
        <td>${order.customerName} (${order.customerPhone})</td>
        <td>${order.items.map(i => `${i.name} x${i.qty}`).join(', ')}</td>
        <td>${formatPrice(order.total)}</td>
        <td>${formatPayment(order.paymentMethod)}</td>
        <td>
          <select class="status-select" data-id="${order.id}" style="padding:0.25rem 0.5rem;border-radius:4px;border:1px solid var(--border);">
            ${['pending','confirmed','preparing','ready','delivered','cancelled'].map(s => 
              `<option value="${s}" ${order.status === s ? 'selected' : ''}>${s.charAt(0).toUpperCase()+s.slice(1)}</option>`
            ).join('')}
          </select>
        </td>
        <td>${formatDate(order.createdAt)}</td>
        <td>
          <button class="admin-btn-icon view-order" data-id="${order.id}" title="View">👁</button>
        </td>
      </tr>
    `).join('') || '<tr><td colspan="9" style="text-align:center;color:var(--text-muted);">No orders found</td></tr>';

    document.querySelectorAll('.view-order').forEach(btn => btn.addEventListener('click', () => showOrderDetail(btn.dataset.id)));
    document.querySelectorAll('.status-select').forEach(sel => sel.addEventListener('change', () => updateOrderStatus(sel.dataset.id, sel.value)));
  }

  async function updateOrderStatus(id, status) {
    try {
      const res = await fetch('/.netlify/functions/update-order-status', {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status })
      });
      const data = await res.json();
      if (data.success) {
        await loadAllData();
        showToast('Status updated', 'success');
      } else throw new Error(data.error);
    } catch (err) {
      showToast('Failed to update: ' + err.message, 'error');
      renderOrders(); // Revert UI
    }
  }

  function showOrderDetail(id) {
    const order = state.orders.find(o => o.id === id);
    if (!order) return;
    
    const paymentMethod = state.config.paymentMethods.find(p => p.id === order.paymentMethod);
    
    els.orderDetailContent.innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin-bottom:1rem;">
        <div><strong>Order ID:</strong> ${order.id}</div>
        <div><strong>Table:</strong> ${order.tableId}</div>
        <div><strong>Customer:</strong> ${order.customerName}</div>
        <div><strong>Phone:</strong> ${order.customerPhone}</div>
        <div><strong>Payment:</strong> ${formatPayment(order.paymentMethod)}</div>
        <div><strong>Status:</strong> <span class="admin-badge ${order.status}">${order.status}</span></div>
        <div><strong>Time:</strong> ${formatDate(order.createdAt)}</div>
        <div><strong>Instructions:</strong> ${order.instructions || 'None'}</div>
      </div>
      <h4 style="margin-bottom:0.5rem;">Items</h4>
      <div class="order-detail-items">
        ${order.items.map(item => `
          <div class="order-detail-item">
            <span>${item.name} x${item.qty}</span>
            <span>${formatPrice(item.price * item.qty)}</span>
          </div>
        `).join('')}
      </div>
      <div style="display:flex;justify-content:space-between;margin-top:1rem;padding-top:1rem;border-top:1px solid var(--border);font-weight:600;">
        <span>Total</span><span>${formatPrice(order.total)}</span>
      </div>
    `;
    openModal(els.orderDetailModal);
  }

  // ===== Tables & QR =====
  function renderTables() {
    const { tables } = state.config;
    const baseUrl = window.location.origin;
    
    els.tablesGrid.innerHTML = tables.map(table => {
      const qrUrl = `${baseUrl}/?table=${table.id}`;
      return `
        <div class="admin-card" style="padding:1.5rem;text-align:center;">
          <h3 style="margin-bottom:0.5rem;">${table.name}</h3>
          <p style="color:var(--text-muted);margin-bottom:1rem;">Capacity: ${table.capacity} people</p>
          <div id="qr-${table.id}" style="margin:1rem auto;"></div>
          <div style="display:flex;gap:0.5rem;justify-content:center;flex-wrap:wrap;">
            <button class="btn btn-secondary btn-sm show-qr" data-table='${JSON.stringify(table)}' data-url="${qrUrl}">Show QR</button>
            <button class="btn btn-primary btn-sm edit-table" data-id="${table.id}">Edit</button>
            <button class="btn btn-danger btn-sm delete-table" data-id="${table.id}">Delete</button>
          </div>
        </div>
      `;
    }).join('');

    // Generate QR codes
    tables.forEach(table => {
      const qrUrl = `${baseUrl}/?table=${table.id}`;
      generateQR(`qr-${table.id}`, qrUrl, 120);
    });

    document.querySelectorAll('.show-qr').forEach(btn => {
      btn.addEventListener('click', () => {
        const table = JSON.parse(btn.dataset.table);
        const url = btn.dataset.url;
        showQRModal(table, url);
      });
    });
    document.querySelectorAll('.edit-table').forEach(btn => btn.addEventListener('click', () => openTableModal(btn.dataset.id)));
    document.querySelectorAll('.delete-table').forEach(btn => btn.addEventListener('click', () => deleteTable(btn.dataset.id)));
  }

  function showQRModal(table, url) {
    els.qrTableName.textContent = table.name;
    els.qrCodeImage.innerHTML = '';
    generateQR('qrCodeImage', url, 256);
    els.downloadQrBtn.onclick = () => downloadQR(url, `table-${table.id}-qr.png`);
    openModal(els.qrModal);
  }

  function generateQR(elementId, text, size) {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.innerHTML = '';
    // Simple QR using Google Charts API (for demo)
    const img = document.createElement('img');
    img.src = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(text)}`;
    img.alt = `QR for ${text}`;
    img.style.border = '1px solid var(--border)';
    img.style.borderRadius = '8px';
    el.appendChild(img);
  }

  function downloadQR(url, filename) {
    const link = document.createElement('a');
    link.href = `https://api.qrserver.com/v1/create-qr-code/?size=512x512&data=${encodeURIComponent(url)}`;
    link.download = filename;
    link.click();
  }

  function openTableModal(id = null) {
    const table = id ? state.config.tables.find(t => t.id === id) : null;
    els.tableModalTitle.textContent = table ? 'Edit Table' : 'Add Table';
    els.tableForm.reset();
    document.getElementById('tableId').value = table?.id || '';
    if (table) {
      els.tableForm.name.value = table.name;
      els.tableForm.capacity.value = table.capacity;
    }
    openModal(els.tableModal);
  }

  async function handleTableSave(e) {
    e.preventDefault();
    const formData = new FormData(els.tableForm);
    const id = formData.get('id');
    const tableData = {
      name: formData.get('name'),
      capacity: parseInt(formData.get('capacity'))
    };

    try {
      const res = await fetch('/.netlify/functions/save-table', {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: id || null, table: tableData })
      });
      const data = await res.json();
      if (data.success) {
        closeModal(els.tableModal);
        await loadAllData();
        showToast(tableData.name + (id ? ' updated' : ' added'), 'success');
      } else throw new Error(data.error);
    } catch (err) {
      showToast('Failed to save: ' + err.message, 'error');
    }
  }

  async function deleteTable(id) {
    if (!confirm('Delete this table?')) return;
    try {
      const res = await fetch('/.netlify/functions/delete-table', {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      const data = await res.json();
      if (data.success) {
        await loadAllData();
        showToast('Table deleted', 'success');
      } else throw new Error(data.error);
    } catch (err) {
      showToast('Failed to delete: ' + err.message, 'error');
    }
  }

  // ===== Settings =====
  function renderSettings() {
    const { restaurant, paymentMethods, categories } = state.config;
    
    // Restaurant form
    els.restaurantForm.name.value = restaurant.name;
    els.restaurantForm.tagline.value = restaurant.tagline;
    els.restaurantForm.phone.value = restaurant.phone;
    els.restaurantForm.address.value = restaurant.address;
    els.restaurantForm.currencySymbol.value = restaurant.currencySymbol;
    els.restaurantForm.taxPercent.value = restaurant.taxPercent;
    els.restaurantForm.deliveryFee.value = restaurant.deliveryFee;
    els.restaurantForm.minimumOrder.value = restaurant.minimumOrder;

    // Payment settings
    els.paymentSettings.innerHTML = paymentMethods.map(p => `
      <div class="admin-card" style="margin-bottom:1rem;padding:1.5rem;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1rem;">
          <h4 style="margin:0;">${getPaymentIcon(p.id)} ${p.name}</h4>
          <label class="toggle-switch">
            <input type="checkbox" ${p.enabled ? 'checked' : ''} data-payment="${p.id}" class="payment-toggle">
            <span class="toggle-slider"></span>
          </label>
        </div>
        ${p.type === 'digital' ? `
          <div class="admin-form-row">
            <div class="admin-form-group"><label>Merchant ID</label><input type="text" name="merchantId" value="${p.config.merchantId || ''}" data-payment="${p.id}"></div>
            <div class="admin-form-group"><label>Secret Key</label><input type="password" name="secretKey" value="${p.config.secretKey || ''}" data-payment="${p.id}"></div>
          </div>
        ` : ''}
      </div>
    `).join('');

    document.querySelectorAll('.payment-toggle').forEach(toggle => {
      toggle.addEventListener('change', () => togglePayment(toggle.dataset.payment, toggle.checked));
    });
    document.querySelectorAll('#paymentSettings input[name="merchantId"], #paymentSettings input[name="secretKey"]').forEach(input => {
      input.addEventListener('blur', () => updatePaymentConfig(input.dataset.payment));
    });

    // Categories
    els.categoriesTable.innerHTML = categories.map(cat => `
      <tr>
        <td style="font-size:1.5rem;">${cat.icon}</td>
        <td>${cat.name}</td>
        <td>${cat.order}</td>
        <td>
          <button class="admin-btn-icon edit-category" data-id="${cat.id}" title="Edit">✏️</button>
          <button class="admin-btn-icon delete-category" data-id="${cat.id}" title="Delete">🗑</button>
        </td>
      </tr>
    `).join('');

    document.querySelectorAll('.edit-category').forEach(btn => btn.addEventListener('click', () => openCategoryModal(btn.dataset.id)));
    document.querySelectorAll('.delete-category').forEach(btn => btn.addEventListener('click', () => deleteCategory(btn.dataset.id)));
  }

  function getPaymentIcon(id) {
    const icons = { esewa: '💳', fonepay: '📱', cod: '💵' };
    return icons[id] || '💳';
  }

  async function handleRestaurantSave(e) {
    e.preventDefault();
    const formData = new FormData(els.restaurantForm);
    const data = {
      name: formData.get('name'),
      tagline: formData.get('tagline'),
      phone: formData.get('phone'),
      address: formData.get('address'),
      currencySymbol: formData.get('currencySymbol'),
      taxPercent: parseFloat(formData.get('taxPercent')),
      deliveryFee: parseInt(formData.get('deliveryFee')),
      minimumOrder: parseInt(formData.get('minimumOrder'))
    };

    try {
      const res = await fetch('/.netlify/functions/save-restaurant', {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const result = await res.json();
      if (result.success) {
        await loadAllData();
        showToast('Settings saved', 'success');
      } else throw new Error(result.error);
    } catch (err) {
      showToast('Failed to save: ' + err.message, 'error');
    }
  }

  async function togglePayment(id, enabled) {
    const method = state.config.paymentMethods.find(p => p.id === id);
    method.enabled = enabled;
    await saveConfig();
  }

  async function updatePaymentConfig(id) {
    const method = state.config.paymentMethods.find(p => p.id === id);
    const merchantId = document.querySelector(`#paymentSettings input[name="merchantId"][data-payment="${id}"]`)?.value || '';
    const secretKey = document.querySelector(`#paymentSettings input[name="secretKey"][data-payment="${id}"]`)?.value || '';
    method.config = { merchantId, secretKey };
    await saveConfig();
  }

  function openCategoryModal(id = null) {
    const cat = id ? state.config.categories.find(c => c.id === id) : null;
    els.categoryModalTitle.textContent = cat ? 'Edit Category' : 'Add Category';
    els.categoryForm.reset();
    document.getElementById('categoryId').value = cat?.id || '';
    if (cat) {
      els.categoryForm.name.value = cat.name;
      els.categoryForm.icon.value = cat.icon;
      els.categoryForm.order.value = cat.order;
    }
    openModal(els.categoryModal);
  }

  async function handleCategorySave(e) {
    e.preventDefault();
    const formData = new FormData(els.categoryForm);
    const id = formData.get('id');
    const catData = {
      name: formData.get('name'),
      icon: formData.get('icon'),
      order: parseInt(formData.get('order'))
    };

    try {
      const res = await fetch('/.netlify/functions/save-category', {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: id || null, category: catData })
      });
      const data = await res.json();
      if (data.success) {
        closeModal(els.categoryModal);
        await loadAllData();
        showToast(catData.name + (id ? ' updated' : ' added'), 'success');
      } else throw new Error(data.error);
    } catch (err) {
      showToast('Failed to save: ' + err.message, 'error');
    }
  }

  async function deleteCategory(id) {
    if (!confirm('Delete this category? Items in this category will be unavailable.')) return;
    try {
      const res = await fetch('/.netlify/functions/delete-category', {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      const data = await res.json();
      if (data.success) {
        await loadAllData();
        showToast('Category deleted', 'success');
      } else throw new Error(data.error);
    } catch (err) {
      showToast('Failed to delete: ' + err.message, 'error');
    }
  }

  async function handlePasswordChange(e) {
    e.preventDefault();
    const formData = new FormData(els.passwordForm);
    const current = formData.get('currentPassword');
    const newPass = formData.get('newPassword');
    const confirm = formData.get('confirmPassword');

    if (newPass !== confirm) {
      showToast('Passwords do not match', 'error');
      return;
    }

    try {
      const res = await fetch('/.netlify/functions/change-password', {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ current, new: newPass })
      });
      const data = await res.json();
      if (data.success) {
        showToast('Password changed', 'success');
        els.passwordForm.reset();
      } else throw new Error(data.error);
    } catch (err) {
      showToast('Failed: ' + err.message, 'error');
    }
  }

  async function saveConfig() {
    try {
      const res = await fetch('/.netlify/functions/save-config', {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify(state.config)
      });
      const data = await res.json();
      return data.success;
    } catch (err) {
      console.error('Save config failed:', err);
      return false;
    }
  }

  // ===== Navigation =====
  function switchSection(section) {
    state.currentSection = section;
    els.navBtns.forEach(btn => btn.classList.toggle('active', btn.dataset.section === section));
    els.sections.forEach(sec => sec.classList.toggle('active', sec.id === `${section}Section`));
    
    // Refresh data when switching to certain sections
    if (section === 'orders') renderOrders();
    if (section === 'tables') renderTables();
    if (section === 'dashboard') renderDashboard();
  }

  // ===== Modal Helpers =====
  function openModal(modal) {
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(modal) {
    modal.classList.remove('open');
    document.body.style.overflow = '';
  }

  function closeAllModals() {
    document.querySelectorAll('.modal.open').forEach(closeModal);
  }

  // ===== Utils =====
  function formatPrice(amount) {
    return `${state.config?.restaurant?.currencySymbol || 'Rs.'} ${amount.toLocaleString()}`;
  }

  function formatPayment(method) {
    const m = state.config?.paymentMethods?.find(p => p.id === method);
    return m ? m.name : method;
  }

  function formatDate(iso) {
    return new Date(iso).toLocaleString('en-NP', { 
      day: '2-digit', month: 'short', year: 'numeric', 
      hour: '2-digit', minute: '2-digit' 
    });
  }

  function showToast(message, type = 'success') {
    const container = getToastContainer();
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icons = { success: '✅', error: '❌', warning: '⚠️' };
    toast.innerHTML = `<span class="toast-icon">${icons[type]}</span><span class="toast-message">${message}</span><button class="toast-close">&times;</button>`;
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
    // Auth
    els.loginForm.addEventListener('submit', handleLogin);
    els.logoutBtn.addEventListener('click', logout);

    // Navigation
    els.navBtns.forEach(btn => btn.addEventListener('click', () => switchSection(btn.dataset.section)));

    // Menu
    els.addMenuItemBtn.addEventListener('click', () => openItemModal());
    els.itemForm.addEventListener('submit', handleItemSave);
    els.itemCancelBtn.addEventListener('click', () => closeModal(els.itemModal));
    els.itemModalClose.addEventListener('click', () => closeModal(els.itemModal));

    // Orders
    els.orderStatusFilter.addEventListener('change', renderOrders);
    els.orderDetailClose.addEventListener('click', () => closeModal(els.orderDetailModal));

    // Tables
    els.addTableBtn.addEventListener('click', () => openTableModal());
    els.tableForm.addEventListener('submit', handleTableSave);
    els.tableCancelBtn.addEventListener('click', () => closeModal(els.tableModal));
    els.tableModalClose.addEventListener('click', () => closeModal(els.tableModal));

    // Categories
    els.addCategoryBtn.addEventListener('click', () => openCategoryModal());
    els.categoryForm.addEventListener('submit', handleCategorySave);
    els.categoryCancelBtn.addEventListener('click', () => closeModal(els.categoryModal));
    els.categoryModalClose.addEventListener('click', () => closeModal(els.categoryModal));

    // Settings
    els.restaurantForm.addEventListener('submit', handleRestaurantSave);
    els.passwordForm.addEventListener('submit', handlePasswordChange);

    // QR Modal
    els.qrModalClose.addEventListener('click', () => closeModal(els.qrModal));

    // Modal backdrop clicks
    document.querySelectorAll('.modal').forEach(modal => {
      modal.addEventListener('click', e => {
        if (e.target === modal) closeModal(modal);
      });
    });

    // Escape key
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') closeAllModals();
    });
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', () => Admin.init());