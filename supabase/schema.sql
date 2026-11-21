-- ==============================================================================
-- NAINA BOUTIQUE — PostgreSQL & Supabase Database Architecture
-- ==============================================================================
-- Run this script in the Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)
-- It will:
--   1. Create `categories` table with slug constraints
--   2. Create `products` table with relationships, constraints & indexes
--   3. Enable Row Level Security (RLS) on both tables
--   4. Define policies: Public READ only, Authenticated WRITE (admin)
--   5. Create `product-images` storage bucket and its security policies
--   6. Insert default categories and initial seed products
-- ==============================================================================

-- 1. Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ------------------------------------------------------------------------------
-- 3. CATEGORIES TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Index on category slug for fast lookup
CREATE INDEX IF NOT EXISTS idx_categories_slug ON public.categories (slug);

-- Category updated_at trigger
DROP TRIGGER IF EXISTS set_categories_updated_at ON public.categories;
CREATE TRIGGER set_categories_updated_at
BEFORE UPDATE ON public.categories
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ------------------------------------------------------------------------------
-- 4. PRODUCTS TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    price NUMERIC(10, 2),
    sale_price NUMERIC(10, 2),
    category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
    image_url TEXT NOT NULL,
    gallery_images TEXT[] DEFAULT '{}',
    sku TEXT,
    availability TEXT NOT NULL DEFAULT 'in_stock' CHECK (availability IN ('in_stock', 'low_stock', 'out_of_stock')),
    is_featured BOOLEAN DEFAULT false NOT NULL,
    seo_title TEXT,
    seo_description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Indexes for optimal querying
CREATE INDEX IF NOT EXISTS idx_products_slug ON public.products (slug);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products (category_id);
CREATE INDEX IF NOT EXISTS idx_products_featured ON public.products (is_featured);
CREATE INDEX IF NOT EXISTS idx_products_availability ON public.products (availability);
CREATE INDEX IF NOT EXISTS idx_products_created_at ON public.products (created_at DESC);

-- Product updated_at trigger
DROP TRIGGER IF EXISTS set_products_updated_at ON public.products;
CREATE TRIGGER set_products_updated_at
BEFORE UPDATE ON public.products
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ------------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- ------------------------------------------------------------------------------
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

-- Categories RLS:
-- Anyone (anon / public) can read categories
CREATE POLICY "Public can view categories"
ON public.categories
FOR SELECT
TO public
USING (true);

-- Only authenticated users (Admin) can insert categories
CREATE POLICY "Authenticated users can insert categories"
ON public.categories
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Only authenticated users (Admin) can update categories
CREATE POLICY "Authenticated users can update categories"
ON public.categories
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- Only authenticated users (Admin) can delete categories
CREATE POLICY "Authenticated users can delete categories"
ON public.categories
FOR DELETE
TO authenticated
USING (true);

-- Products RLS:
-- Anyone can view products
CREATE POLICY "Public can view products"
ON public.products
FOR SELECT
TO public
USING (true);

-- Only authenticated users (Admin) can insert products
CREATE POLICY "Authenticated users can insert products"
ON public.products
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Only authenticated users (Admin) can update products
CREATE POLICY "Authenticated users can update products"
ON public.products
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- Only authenticated users (Admin) can delete products
CREATE POLICY "Authenticated users can delete products"
ON public.products
FOR DELETE
TO authenticated
USING (true);

-- ------------------------------------------------------------------------------
-- 6. STORAGE BUCKET: product-images
-- ------------------------------------------------------------------------------
-- Insert bucket into storage.buckets if not already present
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Storage Policies for 'product-images' bucket
-- Public can read images
CREATE POLICY "Public can read product images"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'product-images');

-- Authenticated admins can upload images
CREATE POLICY "Authenticated users can upload product images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'product-images');

-- Authenticated admins can update images
CREATE POLICY "Authenticated users can update product images"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'product-images')
WITH CHECK (bucket_id = 'product-images');

-- Authenticated admins can delete images
CREATE POLICY "Authenticated users can delete product images"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'product-images');

-- ------------------------------------------------------------------------------
-- 7. INITIAL SEED DATA
-- ------------------------------------------------------------------------------
-- Insert default categories
INSERT INTO public.categories (id, name, slug, description)
VALUES 
    ('a0000000-0000-0000-0000-000000000001', 'Ladies'' Wear', 'ladies', 'Readymade dresses, festive wear, and tailored styles for women.'),
    ('a0000000-0000-0000-0000-000000000002', 'Kids'' Wear', 'kids', 'Comfortable, vibrant readymades and festive frocks for children.')
ON CONFLICT (slug) DO NOTHING;

-- Insert initial products
INSERT INTO public.products (
    id, name, slug, description, price, sale_price, category_id, image_url, gallery_images, sku, availability, is_featured, seo_title, seo_description
)
VALUES 
    (
        'b0000000-0000-0000-0000-000000000001',
        'Rose & Emerald Long Dresses',
        'rose-emerald-long-dresses',
        'Long ladies'' dresses in rose pink and emerald green, with rich prints and carefully finished necklines. Ready to wear, ready to love.',
        2499.00,
        2999.00,
        'a0000000-0000-0000-0000-000000000001',
        'images/ladies-wear.jpg',
        ARRAY['images/ladies-wear.jpg', 'images/pink-dress.jpg'],
        'NB-LAD-001',
        'in_stock',
        true,
        'Rose & Emerald Long Dresses | Naina Boutique Calicut',
        'Shop elegant ladies readymade long dresses in rose pink and emerald green at Naina Boutique, Calicut.'
    ),
    (
        'b0000000-0000-0000-0000-000000000002',
        'White Top & Maroon Set',
        'white-top-maroon-set',
        'A delightful kids'' set with a white top and a deep maroon skirt with straps — a lovely festive combination for the little ones.',
        1299.00,
        1599.00,
        'a0000000-0000-0000-0000-000000000002',
        'images/kids-frock.jpg',
        ARRAY['images/kids-frock.jpg'],
        'NB-KID-001',
        'in_stock',
        true,
        'Kids White Top & Maroon Set | Naina Boutique Calicut',
        'Comfortable and stylish festive readymade kids set available at Naina Boutique on Kacheri, Calicut.'
    ),
    (
        'b0000000-0000-0000-0000-000000000003',
        'Embroidered Pink Dress',
        'embroidered-pink-dress',
        'A rose-pink ladies'' dress with an embroidered yoke — a festive piece for the days that call for colour, grace, and celebration.',
        2899.00,
        null,
        'a0000000-0000-0000-0000-000000000001',
        'images/pink-dress.jpg',
        ARRAY['images/pink-dress.jpg', 'images/ladies-wear.jpg'],
        'NB-LAD-002',
        'in_stock',
        true,
        'Embroidered Pink Festive Dress | Naina Boutique Calicut',
        'Graceful embroidered pink ladies dress for festive occasions at Naina Boutique, Calicut.'
    )
ON CONFLICT (slug) DO NOTHING;
