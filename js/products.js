/**
 * Naina Boutique — Product Data Helpers (Public Facing)
 * Fetches real-time products and categories from Supabase with graceful offline fallback.
 */

import { getClient, isConfigured } from './supabase.js';

/* ---- Fallback Demo Data (Used when Supabase is not yet configured) ---- */
const DEMO_CATEGORIES = [
  { id: 'a0000000-0000-0000-0000-000000000001', name: "Ladies' Wear", slug: 'ladies', description: "Readymade dresses, festive wear, and tailored styles for women." },
  { id: 'a0000000-0000-0000-0000-000000000002', name: "Kids' Wear", slug: 'kids', description: "Comfortable, vibrant readymades and festive frocks for children." }
];

const DEMO_PRODUCTS = [
  {
    id: 'b0000000-0000-0000-0000-000000000001',
    name: "Rose & Emerald Long Dresses",
    slug: "rose-emerald-long-dresses",
    description: "Long ladies' dresses in rose pink and emerald green, with rich prints and carefully finished necklines. Ready to wear, ready to love.",
    price: 2499,
    sale_price: 2999,
    category_id: 'a0000000-0000-0000-0000-000000000001',
    category: { name: "Ladies' Wear", slug: 'ladies' },
    image_url: 'images/ladies-wear.jpg',
    gallery_images: ['images/ladies-wear.jpg', 'images/pink-dress.jpg'],
    sku: 'NB-LAD-001',
    availability: 'in_stock',
    is_featured: true
  },
  {
    id: 'b0000000-0000-0000-0000-000000000002',
    name: "White Top & Maroon Set",
    slug: "white-top-maroon-set",
    description: "A delightful kids' set with a white top and a deep maroon skirt with straps — a lovely festive combination for the little ones.",
    price: 1299,
    sale_price: 1599,
    category_id: 'a0000000-0000-0000-0000-000000000002',
    category: { name: "Kids' Wear", slug: 'kids' },
    image_url: 'images/kids-frock.jpg',
    gallery_images: ['images/kids-frock.jpg'],
    sku: 'NB-KID-001',
    availability: 'in_stock',
    is_featured: true
  },
  {
    id: 'b0000000-0000-0000-0000-000000000003',
    name: "Embroidered Pink Dress",
    slug: "embroidered-pink-dress",
    description: "A rose-pink ladies' dress with an embroidered yoke — a festive piece for the days that call for colour, grace, and celebration.",
    price: 2899,
    sale_price: null,
    category_id: 'a0000000-0000-0000-0000-000000000001',
    category: { name: "Ladies' Wear", slug: 'ladies' },
    image_url: 'images/pink-dress.jpg',
    gallery_images: ['images/pink-dress.jpg', 'images/ladies-wear.jpg'],
    sku: 'NB-LAD-002',
    availability: 'in_stock',
    is_featured: true
  }
];

export async function getCategories() {
  if (!isConfigured()) return DEMO_CATEGORIES;
  try {
    const sb = await getClient();
    const { data, error } = await sb
      .from('categories')
      .select('*')
      .order('name');
    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error('Could not load categories from Supabase:', err.message);
    return [];
  }
}

export async function getProducts({ categorySlug, featured, limit, search } = {}) {
  if (!isConfigured()) {
    let items = [...DEMO_PRODUCTS];
    if (categorySlug && categorySlug !== 'all') {
      items = items.filter(p => p.category?.slug === categorySlug);
    }
    if (featured) items = items.filter(p => p.is_featured);
    if (search) {
      const q = search.toLowerCase();
      items = items.filter(p => p.name.toLowerCase().includes(q) || (p.description && p.description.toLowerCase().includes(q)));
    }
    if (limit) items = items.slice(0, limit);
    return items;
  }

  try {
    const sb = await getClient();
    let query = sb
      .from('products')
      .select('*, category:categories(name, slug)')
      .order('created_at', { ascending: false });

    if (featured) query = query.eq('is_featured', true);
    if (limit) query = query.limit(limit);
    if (search) query = query.ilike('name', `%${search}%`);

    const { data, error } = await query;
    if (error) throw error;

    let items = data || [];
    if (categorySlug && categorySlug !== 'all') {
      items = items.filter(p => p.category?.slug === categorySlug);
    }

    return items;
  } catch (err) {
    console.error('Could not load products from Supabase:', err.message);
    return [];
  }
}

export async function getProductBySlug(slug) {
  if (!isConfigured()) {
    return DEMO_PRODUCTS.find(p => p.slug === slug) || null;
  }

  try {
    const sb = await getClient();
    const { data, error } = await sb
      .from('products')
      .select('*, category:categories(name, slug)')
      .eq('slug', slug)
      .single();

    if (error) throw error;
    return data;
  } catch (err) {
    console.error('Could not load product from Supabase:', err.message);
    return null;
  }
}

export async function getRelatedProducts(categoryId, excludeId, limit = 4) {
  if (!isConfigured()) {
    return DEMO_PRODUCTS.filter(p => p.category_id === categoryId && p.id !== excludeId).slice(0, limit);
  }

  try {
    const sb = await getClient();
    const { data, error } = await sb
      .from('products')
      .select('*, category:categories(name, slug)')
      .eq('category_id', categoryId)
      .neq('id', excludeId)
      .limit(limit);

    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error('Could not load related products from Supabase:', err.message);
    return [];
  }
}

/* ---- HTML Card Renderer with Black & Gold Luxury Theme ---- */

export function renderProductCard(p) {
  const currentUrl = `${window.location.origin}/product.html?slug=${encodeURIComponent(p.slug)}`;
  const waText = encodeURIComponent(`Hi Naina Boutique, I am interested in "${p.name}" (Ref: ${currentUrl}). Is this piece currently available?`);
  
  const priceHtml = p.price
    ? `<div class="price-sale">
        <span class="price">₹${Number(p.price).toLocaleString('en-IN')}</span>
        ${p.sale_price ? `<span class="price-orig">₹${Number(p.sale_price).toLocaleString('en-IN')}</span>` : ''}
       </div>`
    : '<span class="price-inquire">Price on Request</span>';

  const availBadge = p.availability === 'in_stock'
    ? '<span class="avail in">In Stock</span>'
    : p.availability === 'low_stock'
    ? '<span class="avail low">Limited Stock</span>'
    : '<span class="avail out">Out of Stock</span>';

  const categoryName = p.category?.name || 'Exclusive Readymade';

  return `
  <article class="pc rv" data-cat="${p.category?.slug || 'all'}">
    <a href="product.html?slug=${p.slug}" class="pic" aria-label="View details for ${p.name}">
      <img src="${p.image_url}" alt="${p.name} at Naina Boutique" loading="lazy" width="600" height="750">
    </a>
    <div class="pc-content">
      <div class="pc-meta">
        <span class="tag-pill">${categoryName}</span>
        ${availBadge}
      </div>
      <h3><a href="product.html?slug=${p.slug}">${p.name}</a></h3>
      <p>${p.description ? p.description.substring(0, 95) + (p.description.length > 95 ? '…' : '') : ''}</p>
      ${priceHtml}
      <div class="pc-actions">
        <a class="btn pri sm" href="product.html?slug=${p.slug}">View Details</a>
        <a class="btn sm wa" href="https://wa.me/919895763373?text=${waText}" target="_blank" rel="noopener" aria-label="Enquire about ${p.name} on WhatsApp">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M11.998 2C6.477 2 2 6.477 2 12c0 1.775.463 3.44 1.272 4.883L2 22l5.286-1.233A9.953 9.953 0 0 0 11.998 22c5.523 0 10-4.477 10-10s-4.477-10-10-10zm0 18.182a8.168 8.168 0 0 1-4.168-1.145l-.298-.178-3.138.733.779-3.057-.196-.312a8.153 8.153 0 0 1-1.231-4.223C3.746 7.197 7.436 3.818 11.998 3.818c4.564 0 8.254 3.379 8.254 8.182 0 4.805-3.69 8.182-8.254 8.182z"/></svg>
          WhatsApp
        </a>
      </div>
    </div>
  </article>`;
}

export function renderSkeleton(count = 3) {
  return Array.from({ length: count }, () => `
    <div class="pc-skel-wrapper">
      <div class="skel skel-card"></div>
      <div class="skel skel-line w80"></div>
      <div class="skel skel-line w60"></div>
    </div>
  `).join('');
}
