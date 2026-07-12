-- Reference only. The live schema is defined in lib/schema.ts (Drizzle) and
-- applied via drizzle/*.sql + `npm run db:migrate` — not this file directly.
-- Kept here as the original hand-written seed schema Drizzle's tables were
-- written to match.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS folders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  parent_id UUID REFERENCES folders(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS artworks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    folder_id UUID REFERENCES folders(id) ON DELETE SET NULL,
    source_url TEXT,
    source_type TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    imported_at TIMESTAMPTZ DEFAULT NOW(),
    metadata JSONB
);

CREATE TABLE IF NOT EXISTS images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    artwork_id UUID REFERENCES artworks(id) ON DELETE CASCADE,
    page_index INT,
    data BYTEA,
    thumbnail BYTEA,
    mime_type TEXT,
    width INT,
    height INT,
    file_size BIGINT
);

CREATE TABLE IF NOT EXISTS tags (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) UNIQUE NOT NULL,
    namespace VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS artwork_tags (
    artwork_id UUID REFERENCES artworks(id) ON DELETE CASCADE,
    tag_id INT REFERENCES tags(id) ON DELETE CASCADE,
    PRIMARY KEY (artwork_id, tag_id)
);