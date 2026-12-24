import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  jsonb,
  integer,
  bigint,
  boolean,
  serial,
  primaryKey,
  customType,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

// pg-core has no built-in bytea type; this is the standard Drizzle pattern
// for binary columns (image bytes, thumbnails).
const bytea = customType<{ data: Buffer }>({
  dataType() {
    return "bytea";
  },
});

export const folders = pgTable("folders", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  parentId: uuid("parent_id").references(
    (): AnyPgColumn => folders.id,
    { onDelete: "cascade" },
  ),
  hidden: boolean("hidden").notNull().default(false),
});

export const artworks = pgTable("artworks", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  folderId: uuid("folder_id").references(() => folders.id, {
    onDelete: "set null",
  }),
  sourceUrl: text("source_url"),
  sourceType: text("source_type"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  importedAt: timestamp("imported_at", { withTimezone: true }).defaultNow(),
  metadata: jsonb("metadata"),
});

export const images = pgTable("images", {
  id: uuid("id").defaultRandom().primaryKey(),
  artworkId: uuid("artwork_id").references(() => artworks.id, {
    onDelete: "cascade",
  }),
  pageIndex: integer("page_index"),
  data: bytea("data"),
  thumbnail: bytea("thumbnail"),
  mimeType: text("mime_type"),
  width: integer("width"),
  height: integer("height"),
  fileSize: bigint("file_size", { mode: "number" }),
  // Images are uploaded before their artwork exists (artwork_id is null until
  // then); this tells abandoned uploads apart from ones still in progress.
  uploadedAt: timestamp("uploaded_at", { withTimezone: true }).notNull().defaultNow(),
});

export const tags = pgTable("tags", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull().unique(),
  namespace: varchar("namespace", { length: 255 }).notNull().default("general"),
});

export const artworkTags = pgTable(
  "artwork_tags",
  {
    artworkId: uuid("artwork_id")
      .notNull()
      .references(() => artworks.id, { onDelete: "cascade" }),
    tagId: integer("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.artworkId, table.tagId] })],
);

export type Folder = typeof folders.$inferSelect;
export type NewFolder = typeof folders.$inferInsert;
export type Artwork = typeof artworks.$inferSelect;
export type NewArtwork = typeof artworks.$inferInsert;
export type Image = typeof images.$inferSelect;
export type NewImage = typeof images.$inferInsert;
export type Tag = typeof tags.$inferSelect;
