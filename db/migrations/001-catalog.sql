CREATE TABLE IF NOT EXISTS categories (
  slug text PRIMARY KEY CHECK (slug IN ('casuals','sneakers','formal')),
  name text NOT NULL UNIQUE CHECK (btrim(name) <> ''),
  sort_order smallint NOT NULL UNIQUE CHECK (sort_order > 0)
);
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY,
  slug text NOT NULL UNIQUE CHECK (length(slug) <= 80 AND slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  category_slug text NOT NULL REFERENCES categories(slug) ON DELETE RESTRICT,
  name text NOT NULL CHECK (btrim(name) <> ''),
  colorway text NOT NULL CHECK (btrim(colorway) <> ''),
  description text NOT NULL CHECK (btrim(description) <> ''),
  construction_notes text NOT NULL CHECK (btrim(construction_notes) <> ''),
  upper_material text NOT NULL CHECK (btrim(upper_material) <> ''),
  lining_material text NOT NULL CHECK (btrim(lining_material) <> ''),
  insole_material text NOT NULL CHECK (btrim(insole_material) <> ''),
  outsole_material text NOT NULL CHECK (btrim(outsole_material) <> ''),
  closure text NOT NULL CHECK (btrim(closure) <> ''), fit text NOT NULL CHECK (btrim(fit) <> ''),
  care text NOT NULL CHECK (btrim(care) <> ''),
  weight_grams smallint NOT NULL CHECK (weight_grams BETWEEN 1 AND 2000),
  price_minor integer NOT NULL CHECK (price_minor > 0),
  currency text NOT NULL CHECK (currency = 'INR'),
  featured_rank integer NOT NULL CHECK (featured_rank > 0),
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS product_images (
  product_id uuid REFERENCES products(id) ON DELETE CASCADE,
  position smallint CHECK (position > 0),
  src text NOT NULL CHECK (src ~ '^/images/shoes/[a-z0-9-]+/[a-z0-9-]+\.webp$'),
  alt text NOT NULL CHECK (btrim(alt) <> ''),
  width integer NOT NULL CHECK (width > 0), height integer NOT NULL CHECK (height > 0),
  PRIMARY KEY (product_id, position), UNIQUE (product_id, src)
);
CREATE TABLE IF NOT EXISTS product_sizes (
  product_id uuid REFERENCES products(id) ON DELETE CASCADE,
  uk_size smallint CHECK (uk_size BETWEEN 6 AND 11),
  stock_count integer NOT NULL CHECK (stock_count >= 0), updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (product_id, uk_size)
);
CREATE INDEX IF NOT EXISTS catalog_featured ON products(featured_rank, slug) WHERE is_published;
CREATE INDEX IF NOT EXISTS catalog_category ON products(category_slug, featured_rank, slug) WHERE is_published;
CREATE INDEX IF NOT EXISTS catalog_price ON products(price_minor, slug) WHERE is_published;
CREATE INDEX IF NOT EXISTS catalog_stock ON product_sizes(uk_size, product_id) WHERE stock_count > 0;
