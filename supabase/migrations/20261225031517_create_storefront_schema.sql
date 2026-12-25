-- App schema and safe sample catalog data.
CREATE TABLE public.products (
  id serial PRIMARY KEY,
  name text NOT NULL,
  description text,
  price numeric(10, 2) NOT NULL,
  original_price numeric(10, 2),
  images text[] NOT NULL DEFAULT '{}',
  details jsonb NOT NULL DEFAULT '[]'::jsonb,
  stock integer NOT NULL DEFAULT 0,
  sku text,
  collection text,
  colors text[] NOT NULL DEFAULT '{}',
  sizes text[] NOT NULL DEFAULT '{}',
  variants jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_new boolean NOT NULL DEFAULT false,
  is_bestseller boolean NOT NULL DEFAULT false,
  is_featured boolean NOT NULL DEFAULT false,
  published boolean NOT NULL DEFAULT true,
  condition text NOT NULL DEFAULT 'Good',
  category text NOT NULL DEFAULT 'Women',
  sustainability_info text,
  warranty text NOT NULL DEFAULT '14 days',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.categories (
  id serial PRIMARY KEY,
  name text NOT NULL UNIQUE,
  description text,
  image_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.orders (
  id serial PRIMARY KEY,
  customer_name text NOT NULL,
  phone text NOT NULL,
  address text NOT NULL,
  governorate text,
  city text,
  delivery_notes text,
  payment_method text NOT NULL DEFAULT 'cod',
  status text NOT NULL DEFAULT 'pending',
  total_amount numeric(10, 2) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.order_items (
  id serial PRIMARY KEY,
  order_id integer NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id integer NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  product_name text NOT NULL,
  quantity integer NOT NULL,
  unit_price numeric(10, 2) NOT NULL,
  size text,
  color text
);

CREATE TABLE public.admin_users (
  id serial PRIMARY KEY,
  username text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.subscribers (
  id serial PRIMARY KEY,
  email text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscribers ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE
  public.products,
  public.categories,
  public.orders,
  public.order_items,
  public.admin_users,
  public.subscribers
FROM anon, authenticated;

GRANT SELECT ON TABLE public.products, public.categories TO anon, authenticated;

CREATE POLICY "Published products are publicly readable"
  ON public.products
  FOR SELECT
  TO anon, authenticated
  USING (published = true);

CREATE POLICY "Categories are publicly readable"
  ON public.categories
  FOR SELECT
  TO anon, authenticated
  USING (true);

INSERT INTO public.categories (name, description)
VALUES
  ('Women', 'Women''s apparel'),
  ('Men', 'Men''s apparel'),
  ('Accessories', 'Bags and accessories')
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.products (
  name,
  description,
  price,
  original_price,
  stock,
  sku,
  collection,
  colors,
  sizes,
  variants,
  is_new,
  is_bestseller,
  is_featured,
  category,
  sustainability_info,
  warranty
)
SELECT
  sample.name,
  sample.description,
  sample.price,
  sample.original_price,
  sample.stock,
  sample.sku,
  sample.collection,
  sample.colors,
  sample.sizes,
  sample.variants,
  sample.is_new,
  sample.is_bestseller,
  sample.is_featured,
  sample.category,
  sample.sustainability_info,
  sample.warranty
FROM (
  VALUES
    (
      'Test Linen Shirt',
      'Sample product for testing the storefront catalog.',
      39.90::numeric,
      49.90::numeric,
      12,
      'TEST-LINEN-001',
      'Spring Essentials',
      ARRAY['Ivory', 'Sage']::text[],
      ARRAY['S', 'M', 'L']::text[],
      '[{"size":"S","color":"Ivory","stock":4},{"size":"M","color":"Sage","stock":8}]'::jsonb,
      true,
      false,
      true,
      'Women',
      'Sample listing; sustainability details are illustrative.',
      '14 days'
    ),
    (
      'Test Canvas Tote',
      'Sample accessory for testing product cards and category filters.',
      24.50::numeric,
      NULL::numeric,
      20,
      'TEST-TOTE-001',
      'Everyday',
      ARRAY['Natural', 'Black']::text[],
      ARRAY[]::text[],
      '[]'::jsonb,
      false,
      true,
      true,
      'Accessories',
      'Sample listing; materials are illustrative.',
      '14 days'
    ),
    (
      'Test Cotton Tee',
      'Sample menswear product for testing category filtering.',
      19.00::numeric,
      NULL::numeric,
      15,
      'TEST-TEE-001',
      'Basics',
      ARRAY['White', 'Navy']::text[],
      ARRAY['S', 'M', 'L', 'XL']::text[],
      '[{"size":"M","color":"Navy","stock":6},{"size":"L","color":"White","stock":9}]'::jsonb,
      true,
      true,
      false,
      'Men',
      NULL::text,
      '14 days'
    )
) AS sample(
  name,
  description,
  price,
  original_price,
  stock,
  sku,
  collection,
  colors,
  sizes,
  variants,
  is_new,
  is_bestseller,
  is_featured,
  category,
  sustainability_info,
  warranty
)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.products existing
  WHERE existing.sku = sample.sku
);