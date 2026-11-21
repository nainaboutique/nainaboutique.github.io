# NAINA BOUTIQUE — Premium Boutique Website & Admin Management System

A production-ready fashion boutique web application and administrative management system for **Naina Boutique** (Kacheri, Calicut, Kerala).

---

## ✦ Luxury Visual Identity & Design System

The application features a luxury **Black and Champagne Gold** editorial aesthetic tailored for high-end fashion boutiques:

* **Primary Black (`#0B0B0B`)**: Deep editorial luxury background for navbar, hero, and footer.
* **Charcoal (`#171717`)**: Subtle contrast layer for card surfaces, announcement bar, and admin panels.
* **Champagne Gold (`#C6A15B`)**: Primary signature brand accent for typography highlights, buttons, and badges.
* **Soft Gold (`#D8BD83`)**: Elegant secondary glow for borders, ratings, and hover interactions.
* **Warm Ivory (`#F7F3EA`)**: Warm, welcoming base tone for collection and story sections.
* **Pure White (`#FFFFFF`)**: High-contrast crisp canvas for product displays and photography.

### Typography
* **Headings**: *Cormorant Garamond* (Serif — Timeless fashion editorial prestige)
* **Body**: *DM Sans* (Clean, legible, modern geometric sans-serif)

---

## ✦ Project Structure

```
c:/Users/AJ/Desktop/Naina-Boutiqe/
├── 404.html                     # Custom 404 error page
├── about.html                   # Boutique story, values, and location
├── collections.html             # Categorized collection showcase
├── contact.html                 # Contact details, store hours & WhatsApp concierge
├── gallery.html                 # Full style inspiration image grid with lightbox
├── index.html                   # Extended homepage with animated clothing rack hero
├── privacy.html                 # Boutique Privacy Policy
├── product.html                 # Dynamic individual product details page
├── robots.txt                   # Search crawler directives
├── shop.html                    # Live product catalogue with category & search filters
├── sitemap.xml                  # XML sitemap for search engines
├── terms.html                   # Terms & conditions
├── .env.example                 # Environment variables template
├── README.md                    # Project documentation & deployment manual
│
├── admin/                       # Secure Administrative Dashboard
│   ├── add-product.html         # Product creation form with image upload & auto-slug
│   ├── categories.html          # Category management (Create, Edit, Delete)
│   ├── edit-product.html        # Product modification & image replacement
│   ├── index.html               # Real-time database metrics & recently added items
│   ├── login.html               # Secure Supabase Auth login with session persistence
│   ├── products.html            # Data table with live search, filters, and CRUD
│   ├── settings.html            # Supabase connection manager & credential tester
│   ├── css/
│   │   └── admin.css            # Luxury Black & Gold Admin design system
│   └── js/
│       ├── admin.js             # Table filters, modals, toasts, CRUD helpers
│       ├── auth.js              # Route guards, authentication, session manager
│       └── storage.js           # Supabase Storage image uploader with validation
│
├── css/
│   └── style.css                # Master luxury customer-facing stylesheet
├── images/                      # Boutique photography (storefront, ladies, kids)
├── js/
│   ├── main.js                  # Shared interactions, reveals, rack physics & theme
│   ├── products.js              # Live Supabase product helpers & card renderer
│   ├── supabase-config.js       # Default client configuration
│   └── supabase.js              # Unified Supabase SDK loader & connection tester
└── supabase/
    └── schema.sql               # PostgreSQL schema, RLS policies, triggers & seeds
```

---

## ✦ Backend & Database Architecture

The system uses **Supabase** (PostgreSQL, Supabase Auth, and Supabase Storage).

### 1. Database Tables

#### `categories`
* `id` (UUID, Primary Key)
* `name` (TEXT, e.g. "Ladies' Wear")
* `slug` (TEXT, Unique URL slug)
* `description` (TEXT)
* `created_at` (TIMESTAMPTZ)
* `updated_at` (TIMESTAMPTZ, auto-updated via trigger)

#### `products`
* `id` (UUID, Primary Key)
* `name` (TEXT)
* `slug` (TEXT, Unique)
* `description` (TEXT)
* `price` (NUMERIC(10,2))
* `sale_price` (NUMERIC(10,2), Optional original price)
* `category_id` (UUID, Foreign Key → `categories.id`)
* `image_url` (TEXT, Primary photograph URL)
* `gallery_images` (TEXT[], Array of additional angle URLs)
* `sku` (TEXT, Optional SKU)
* `availability` (TEXT, `in_stock` | `low_stock` | `out_of_stock`)
* `is_featured` (BOOLEAN, Toggle for homepage prominence)
* `seo_title` (TEXT, Custom meta title)
* `seo_description` (TEXT, Custom meta description)
* `created_at` (TIMESTAMPTZ)
* `updated_at` (TIMESTAMPTZ)

### 2. Row Level Security (RLS)
* **Public Visitors**: Read-only (`SELECT`) access to published products and categories.
* **Authenticated Administrators**: Full write permissions (`INSERT`, `UPDATE`, `DELETE`) enforced at the database level.
* **Storage Bucket (`product-images`)**: Public read access; write/update/delete restricted to authenticated admin sessions.

---

## ✦ Setup & Supabase Configuration

### Step 1: Run the Database Migration
1. Go to your [Supabase Dashboard](https://app.supabase.com).
2. Open your project → navigate to **SQL Editor** on the left menu.
3. Click **New Query**.
4. Open `/supabase/schema.sql` from this repository, copy its contents, and paste into the editor.
5. Click **Run**.
6. This automatically creates tables, triggers, indexes, RLS policies, storage bucket, and initial seed data.

### Step 2: Create an Administrator Account
1. In Supabase Dashboard, navigate to **Authentication** → **Users**.
2. Click **Add User** → **Create User**.
3. Enter your administrator email (e.g. `owner@nainaboutique.in`) and a secure password.
4. Confirm email creation (auto-confirm is recommended for admin users).

### Step 3: Connect Credentials in Admin Settings
1. Enter your:
   * **Supabase Project URL**: `https://your-project.supabase.co`
   * **Supabase Anon Public Key**: `eyJhbGciOiJIUzI1NiIsInR5cCI6...`
2. For local setup, enter these values at `/admin/settings.html`, click **Test Connection**, then **Save Database Credentials**. The settings page stores them only in the current browser.
3. For GitHub Pages or another static host, also set `url` and `anonKey` in `js/supabase-config.js`, then push and redeploy. GitHub Pages does not read `.env` files, and browser-local settings are not available to customers on other devices.
4. Open `/admin/login.html` and sign in with the Supabase Auth user you created. Quick Demo Login is only a non-persistent preview.
5. Products without **Mark as Featured on Homepage** checked appear in Shop, but not in the homepage featured section.

---

## ✦ Live Synchronization Features

* **Instant Catalogue Updates**: Adding a new dress in the admin portal surfaces it on Shop and collections. Check **Mark as Featured on Homepage** to include it in the homepage featured section.
* **Live Price & Stock Adjustments**: Updating prices or marking an item `out_of_stock` reflects dynamically across all public cards and detail views.
* **Direct WhatsApp Concierge**: Every product card and detail page automatically formats a pre-filled WhatsApp message including the product name and current link, routing to `9895763373`.
* **Demo Preview**: If Supabase credentials are missing, the public site shows curated sample pieces. These are previews; admin changes are not saved. When a database is configured, an empty catalogue stays empty instead of showing sample products.

---

## ✦ Deployment Instructions

Because the application uses native ES Modules and modern web standards with no heavy build step required, it can be deployed directly to any modern static hosting service:

### Option A: Netlify
1. Drag and drop the `Naina-Boutiqe` directory onto [Netlify Drop](https://app.netlify.com/drop).
2. Set custom domain (e.g. `nainaboutique.in`).
3. Done!

### Option B: Vercel
1. Run `vercel deploy` or import repository.
2. Select root directory as project root.
3. Deploy!

### Option C: GitHub Pages / Cloudflare Pages
* Simply push to repository and enable GitHub Pages on `main` branch.

---

## ✦ Verified Business Metadata (No Inventions)

* **Business Name**: Naina Boutique
* **Category**: Ladies' & Kids' Readymades
* **Location**: Kacheri, Calicut, Kerala 673317
* **Contact Phone**: 9895763373
* **WhatsApp**: `https://wa.me/919895763373`
* **Operating Hours**: Call to confirm today’s opening and closing times
* **Google Rating**: 5.0 ★ (3 verified reviews on Google)
