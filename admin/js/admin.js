/**
 * Naina Boutique Admin — Main Controller & CRUD Operations
 */

import { getClient, isConfigured, saveConfig, getConfig, testConnection } from '../../js/supabase.js';
import { uploadProductImage } from './storage.js';

/* ---- Notification Toast Helper ---- */
export function showToast(message, type = 'success') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span>${type === 'success' ? '✦' : '⚠'}</span>
    <span>${message}</span>
  `;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

/* ---- Confirmation Modal Helper ---- */
export function showConfirmModal({ title, message, confirmText = 'Delete', onConfirm }) {
  let modal = document.getElementById('admin-confirm-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'admin-confirm-modal';
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal-box">
        <h3 class="modal-title" id="modal-title-text">Confirm Action</h3>
        <p class="modal-text" id="modal-msg-text">Are you sure you want to proceed?</p>
        <div class="modal-actions">
          <button class="btn-admin sec" id="modal-cancel-btn" type="button">Cancel</button>
          <button class="btn-admin danger" id="modal-action-btn" type="button">Confirm</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('modal-cancel-btn').onclick = () => modal.classList.remove('open');
    modal.onclick = (e) => { if (e.target === modal) modal.classList.remove('open'); };
  }

  document.getElementById('modal-title-text').textContent = title;
  document.getElementById('modal-msg-text').textContent = message;
  const actionBtn = document.getElementById('modal-action-btn');
  actionBtn.textContent = confirmText;
  actionBtn.onclick = () => {
    modal.classList.remove('open');
    if (onConfirm) onConfirm();
  };

  modal.classList.add('open');
}

/* ---- Slug Generator ---- */
export function generateSlug(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

/* ---- Overview Stats Loader ---- */
export async function loadOverviewStats() {
  const totalEl = document.getElementById('stat-total-products');
  const availableEl = document.getElementById('stat-available-products');
  const outOfStockEl = document.getElementById('stat-out-of-stock');
  const categoriesEl = document.getElementById('stat-total-categories');
  const recentTable = document.getElementById('recent-products-tbody');

  if (!isConfigured()) {
    // Show static demo stats
    if (totalEl) totalEl.textContent = '3';
    if (availableEl) availableEl.textContent = '3';
    if (outOfStockEl) outOfStockEl.textContent = '0';
    if (categoriesEl) categoriesEl.textContent = '2';
    if (recentTable) {
      recentTable.innerHTML = `
        <tr>
          <td><img src="../images/ladies-wear.jpg" class="table-thumb" alt="Demo"></td>
          <td><strong class="table-prod-name">Rose & Emerald Long Dresses</strong><span class="table-prod-slug">rose-emerald-long-dresses</span></td>
          <td>Ladies' Wear</td>
          <td>₹2,499</td>
          <td><span class="badge instock">In Stock</span></td>
          <td>Just now</td>
        </tr>
      `;
    }
    return;
  }

  try {
    const sb = await getClient();

    // Query Products Count
    const { count: totalCount } = await sb.from('products').select('*', { count: 'exact', head: true });
    const { count: inStockCount } = await sb.from('products').select('*', { count: 'exact', head: true }).eq('availability', 'in_stock');
    const { count: outStockCount } = await sb.from('products').select('*', { count: 'exact', head: true }).eq('availability', 'out_of_stock');
    const { count: catCount } = await sb.from('categories').select('*', { count: 'exact', head: true });

    if (totalEl) totalEl.textContent = totalCount ?? 0;
    if (availableEl) availableEl.textContent = inStockCount ?? 0;
    if (outOfStockEl) outOfStockEl.textContent = outStockCount ?? 0;
    if (categoriesEl) categoriesEl.textContent = catCount ?? 0;

    // Recent Products
    const { data: recent, error } = await sb
      .from('products')
      .select('*, category:categories(name)')
      .order('created_at', { ascending: false })
      .limit(5);

    if (recentTable && recent) {
      if (recent.length === 0) {
        recentTable.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:2rem;color:var(--admin-muted)">No products added yet. <a href="add-product.html" style="color:var(--admin-gold);text-decoration:underline">Add your first piece</a>.</td></tr>`;
      } else {
        recentTable.innerHTML = recent.map(p => `
          <tr>
            <td><img src="${p.image_url}" class="table-thumb" alt="${p.name}"></td>
            <td>
              <strong class="table-prod-name">${p.name}</strong>
              <span class="table-prod-slug">${p.slug}</span>
            </td>
            <td>${p.category?.name || 'Uncategorized'}</td>
            <td>${p.price ? '₹' + Number(p.price).toLocaleString('en-IN') : 'Enquiry'}</td>
            <td><span class="badge ${p.availability === 'in_stock' ? 'instock' : p.availability === 'low_stock' ? 'lowstock' : 'outstock'}">${p.availability.replace('_', ' ')}</span></td>
            <td>${new Date(p.updated_at || p.created_at).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}</td>
          </tr>
        `).join('');
      }
    }
  } catch (err) {
    console.error('Error loading stats:', err);
    showToast('Could not load live database stats.', 'error');
  }
}

/* ---- Products Table Loader & Filters ---- */
let _allAdminProducts = [];

export async function loadProductsTable() {
  const tbody = document.getElementById('admin-products-tbody');
  const catSelect = document.getElementById('filter-category');
  const countEl = document.getElementById('products-count');
  if (!tbody) return;

  tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:3rem;color:var(--admin-muted)">Loading catalogue from database…</td></tr>`;

  // Fetch categories for filter dropdown
  if (catSelect) {
    try {
      if (isConfigured()) {
        const sb = await getClient();
        const { data: cats } = await sb.from('categories').select('id, name, slug').order('name');
        if (cats && cats.length) {
          catSelect.innerHTML = '<option value="all">All Categories</option>' + cats.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
        }
      }
    } catch (e) {}
  }

  if (!isConfigured()) {
    // Demo fallback products
    _allAdminProducts = [
      {
        id: 'b0000000-0000-0000-0000-000000000001',
        name: "Rose & Emerald Long Dresses",
        slug: "rose-emerald-long-dresses",
        category_id: 'ladies',
        category: { name: "Ladies' Wear" },
        price: 2499,
        availability: 'in_stock',
        image_url: '../images/ladies-wear.jpg',
        updated_at: new Date().toISOString()
      },
      {
        id: 'b0000000-0000-0000-0000-000000000002',
        name: "White Top & Maroon Set",
        slug: "white-top-maroon-set",
        category_id: 'kids',
        category: { name: "Kids' Wear" },
        price: 1299,
        availability: 'in_stock',
        image_url: '../images/kids-frock.jpg',
        updated_at: new Date().toISOString()
      },
      {
        id: 'b0000000-0000-0000-0000-000000000003',
        name: "Embroidered Pink Dress",
        slug: "embroidered-pink-dress",
        category_id: 'ladies',
        category: { name: "Ladies' Wear" },
        price: 2899,
        availability: 'in_stock',
        image_url: '../images/pink-dress.jpg',
        updated_at: new Date().toISOString()
      }
    ];
    renderAdminProductsTable(_allAdminProducts);
    return;
  }

  try {
    const sb = await getClient();
    const { data, error } = await sb
      .from('products')
      .select('*, category:categories(name)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    _allAdminProducts = data || [];
    renderAdminProductsTable(_allAdminProducts);
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:3rem;color:#FF8A80">Failed to load products: ${err.message}</td></tr>`;
  }
}

export function renderAdminProductsTable(products) {
  const tbody = document.getElementById('admin-products-tbody');
  const countEl = document.getElementById('products-count');
  if (!tbody) return;

  if (countEl) countEl.textContent = `(${products.length})`;

  if (!products.length) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:4rem;color:var(--admin-muted)">No matching products found.</td></tr>`;
    return;
  }

  tbody.innerHTML = products.map(p => `
    <tr>
      <td><img src="${p.image_url}" class="table-thumb" alt="${p.name}"></td>
      <td>
        <strong class="table-prod-name">${p.name}</strong>
        <span class="table-prod-slug">/${p.slug}</span>
      </td>
      <td>${p.category?.name || 'Uncategorized'}</td>
      <td>${p.price ? '₹' + Number(p.price).toLocaleString('en-IN') : '—'}</td>
      <td>
        <span class="badge ${p.availability === 'in_stock' ? 'instock' : p.availability === 'low_stock' ? 'lowstock' : 'outstock'}">
          ${p.availability.replace('_', ' ')}
        </span>
      </td>
      <td>${new Date(p.updated_at || p.created_at).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
      <td>
        <div style="display:flex;gap:0.4rem">
          <a class="btn-admin sec sm" href="edit-product.html?id=${p.id}" title="Edit product">Edit</a>
          <button class="btn-admin danger sm" type="button" data-del-id="${p.id}" data-del-name="${p.name}" title="Delete product">Delete</button>
        </div>
      </td>
    </tr>
  `).join('');

  // Attach delete handlers
  tbody.querySelectorAll('[data-del-id]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.delId;
      const name = btn.dataset.delName;
      showConfirmModal({
        title: 'Delete Product',
        message: `Are you sure you want to delete "${name}"? This action removes it permanently from both the admin catalogue and the public website.`,
        confirmText: 'Delete Forever',
        onConfirm: () => deleteProduct(id, name)
      });
    };
  });
}

export function filterAdminProducts() {
  const search = (document.getElementById('search-products')?.value || '').toLowerCase().trim();
  const cat = document.getElementById('filter-category')?.value || 'all';
  const avail = document.getElementById('filter-availability')?.value || 'all';

  const filtered = _allAdminProducts.filter(p => {
    const matchSearch = !search || p.name.toLowerCase().includes(search) || p.slug.toLowerCase().includes(search);
    const matchCat = cat === 'all' || p.category_id === cat;
    const matchAvail = avail === 'all' || p.availability === avail;
    return matchSearch && matchCat && matchAvail;
  });

  renderAdminProductsTable(filtered);
}

/* ---- Delete Product Action ---- */
export async function deleteProduct(productId, productName) {
  if (!isConfigured()) {
    _allAdminProducts = _allAdminProducts.filter(p => p.id !== productId);
    renderAdminProductsTable(_allAdminProducts);
    showToast(`Deleted "${productName}" (Demo Mode)`);
    return;
  }

  try {
    const sb = await getClient();
    const { error } = await sb.from('products').delete().eq('id', productId);
    if (error) throw error;

    showToast(`Successfully deleted "${productName}"`);
    loadProductsTable();
  } catch (err) {
    showToast(`Error deleting product: ${err.message}`, 'error');
  }
}

/* ---- Populate Category Select on Add/Edit Product ---- */
export async function populateCategoryDropdown(selectEl, selectedId = null) {
  if (!selectEl) return;
  selectEl.innerHTML = '<option value="">Select a category</option>';

  try {
    let cats = [];
    if (isConfigured()) {
      const sb = await getClient();
      const { data } = await sb.from('categories').select('*').order('name');
      cats = data || [];
    } else {
      cats = [
        { id: 'a0000000-0000-0000-0000-000000000001', name: "Ladies' Wear" },
        { id: 'a0000000-0000-0000-0000-000000000002', name: "Kids' Wear" }
      ];
    }

    cats.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = c.name;
      if (selectedId && (c.id === selectedId || c.slug === selectedId)) opt.selected = true;
      selectEl.appendChild(opt);
    });
  } catch (err) {
    console.warn('Could not populate categories:', err);
  }
}
