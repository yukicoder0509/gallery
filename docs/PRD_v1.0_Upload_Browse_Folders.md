# Gallery — Product Requirements Document

**Version 1.0 — Upload, browse, folders (MVP).** See `PRD_v1.1_Reading_Modes_Path_Display.md` for the next version (artwork reading modes and folder path display), which builds on this one.

## 1. Overview

A self-hosted image gallery for archiving artwork saved from other sites (Pixiv, Twitter/X, ArtStation, etc.). Single user, no accounts or auth. Built on Next.js with Postgres storage (images as BYTEA) and a folder/tag data model already defined in `migrations/001_init.sql`.

**Problem:** art scattered across bookmarks, downloads folders, and third-party sites (which can delete or rate-limit access) with no reliable personal archive or way to browse it.

**Solution:** upload artwork (single images or multi-page works) into a self-hosted library, organize into folders, and browse via a grid/detail UI.

## 2. Goals (v1 / MVP)

- Upload one or more images as a single "artwork" (supports multi-page works via `page_index`).
- Store optional source metadata (`source_url`, `source_type`, title, description) for provenance.
- Browse artworks in a gallery grid on the home page.
- View an artwork's detail page (full image(s), metadata, source link).
- Organize artworks into a folder tree (create, nest, move artworks between folders).
- Serve images efficiently (thumbnails in grid, full image on detail page).
- Mobile-first responsive layout — gallery grid, artwork detail, upload, and folder views are designed for phone screens first, then scale up to tablet/desktop.

## 3. Non-goals (v1)

- Multi-user accounts, auth, or permissions — single user only.
- Tagging UI / tag-based search (`tags` / `artwork_tags` tables exist in schema but are unused in v1).
- Automated import (auto-fetching image + metadata from a pasted URL) — v1 upload is manual file selection; `source_url`/`source_type` are optional freeform fields the user fills in themselves.
- Editing/deleting images after upload (beyond deleting the whole artwork).
- Native mobile app (iOS/Android) — this is a mobile-first responsive web UI, not an installable app.

## 4. Persona

**The Collector (primary and only user):** saves art they like from around the web and wants a private, permanent, searchable-by-browsing archive that won't disappear when a source site takes something down.

## 5. User Stories

### Epic A — Upload

**A1. Upload a single image**
As the user, I want to upload one image file with a title, so that it's saved permanently in my library.
- Acceptance: user selects a file, enters a title (required), optional description, optional source URL/type; on submit, an `artworks` row and one `images` row (`page_index = 0`) are created; a thumbnail is generated; user is redirected to the artwork detail page.

**A2. Upload a multi-page artwork**
As the user, I want to upload multiple images as one artwork (e.g. a comic page set), so that they stay together and are viewed as a sequence.
- Acceptance: user selects multiple files in one upload flow; each becomes an `images` row linked to the same `artwork_id` with sequential `page_index`; detail page renders them in order.

**A3. Assign a folder on upload**
As the user, I want to optionally place a new artwork into an existing folder while uploading, so that I don't have to organize it later.
- Acceptance: upload form includes a folder picker (optional); if omitted, `folder_id` is null (unfiled).

**A4. See upload progress and errors**
As the user, I want clear feedback if an upload is in progress, succeeds, or fails (e.g. bad file type), so that I know whether to retry.
- Acceptance: unsupported MIME types (anything other than JPEG, PNG, WebP, GIF) are rejected client-side and server-side with a readable error; success shows a confirmation and link to the new artwork.

### Epic B — Browse

**B1. View gallery grid**
As the user, I want the home page to show a thumbnail grid of all artworks (most recent first), so that I can quickly scan my collection.
- Acceptance: grid paginates or infinite-scrolls; each card shows thumbnail, title, and folder (if any); loads thumbnails, not full images; grid is 2 columns on phone width, scaling to more columns on wider viewports.

**B2. View artwork detail**
As the user, I want to click an artwork to see it full-size with its title, description, source link, and all pages, so that I can appreciate and reference it.
- Acceptance: `/artworks/[id]` renders full image(s) in `page_index` order, metadata, and a link to `source_url` if present (opens in new tab).

**B3. Serve images efficiently**
As the user, I want thumbnails in the grid and full-resolution images only on the detail page, so that browsing stays fast.
- Acceptance: `GET /api/images/[id]` serves raw bytes with correct `mime_type` and caching headers; a `?thumb=1` (or equivalent) variant serves the stored thumbnail.

**B4. Empty and loading states**
As the user, I want a clear empty state when a folder or the whole gallery has no artworks yet, so that the app doesn't look broken.
- Acceptance: empty grid shows a message and a prompt to upload.

### Epic C — Folders

**C1. Create a folder**
As the user, I want to create named folders (optionally nested under another folder), so that I can organize artworks by series, artist, or theme.
- Acceptance: create form takes a name and optional parent folder; new folder appears in the folder tree immediately.

**C2. Browse a folder**
As the user, I want to click into a folder and see only the artworks inside it, so that I can navigate my collection hierarchically.
- Acceptance: `/folders/[id]` shows the folder's direct artworks and its subfolders; breadcrumb shows the path back to root.

**C3. Move an artwork between folders**
As the user, I want to change an artwork's folder from its detail page, so that I can reorganize without re-uploading.
- Acceptance: folder picker on the detail page updates `folder_id`; artwork disappears from old folder's view and appears in the new one.

**C4. Delete a folder**
As the user, I want to delete an empty or non-empty folder, so that I can clean up my structure.
- Acceptance: deleting a folder cascades per schema (`ON DELETE CASCADE` removes subfolders; artworks inside get `folder_id` set to null per `ON DELETE SET NULL`) — user is warned before deleting a non-empty folder.

**C5. Rename a folder**
As the user, I want to rename a folder, so that I can fix typos or reflect renamed series without losing its contents.
- Acceptance: rename updates `name` in place; artworks and subfolders keep their associations.

### Epic D — Delete / Manage

**D1. Delete an artwork**
As the user, I want to permanently delete an artwork (and all its pages), so that I can remove things I no longer want archived.
- Acceptance: deletes the `artworks` row; `images` rows cascade-delete per schema; user is asked to confirm.

## 6. Data model (reference — already defined)

Per `migrations/001_init.sql`:

- `folders(id, name, parent_id → folders)` — self-referencing tree, cascade delete.
- `artworks(id, title, description, folder_id → folders, source_url, source_type, created_at, imported_at, metadata JSONB)`.
- `images(id, artwork_id → artworks, page_index, data BYTEA, thumbnail BYTEA, mime_type, width, height, file_size)`.
- `tags(id, name, namespace)` and `artwork_tags(artwork_id, tag_id)` — schema exists, not exposed in v1 UI.

No schema changes should be required for the v1 scope above.

## 7. Technical decisions

Resolved ahead of implementation:

- **Data layer:** Drizzle ORM + Drizzle Kit. Schema lives in `lib/schema.ts`; `drizzle-kit generate` writes migration SQL to `drizzle/`; `npm run db:migrate` applies pending ones via Drizzle's programmatic migrator (`lib/migrate.ts`). `migrations/001_init.sql` is kept as the original reference schema Drizzle's tables were written to match, but is no longer applied directly.
- **Uploads:** handled via Next.js Server Actions (`actions/upload.ts`), not a separate REST API route. The upload form posts `FormData` directly to a server action.
- **File size limit:** no hard cap in v1 — only MIME type is validated. Revisit if storage growth becomes a problem (BYTEA-in-Postgres has no built-in limit, but backup size and query performance should be watched as the library grows).
- **Supported formats:** JPEG, PNG, WebP, GIF (`image/jpeg`, `image/png`, `image/webp`, `image/gif`). Anything else is rejected client- and server-side with a readable error.

## 8. Success criteria

- User can go from "image saved on their computer" to "browsable in the gallery, filed in a folder" in under a minute.
- Gallery grid and detail pages load thumbnails/images without noticeable lag on a personal library (target: comfortably handles low thousands of artworks).
- Zero data loss: uploaded originals are never modified or re-compressed, only thumbnailed separately.

## 9. Future / Phase 2 (explicitly deferred)

- Tag creation, assignment, and tag-based filtering/search.
- Auto-import: paste a source URL and have the app fetch the image + metadata automatically.
- Full-text search across title/description.
- Multi-user accounts and sharing/permissions.
- Editing metadata in bulk; drag-and-drop reordering of pages within an artwork.

## 10. Open questions

- Should `imported_at` vs `created_at` distinction be surfaced in the UI, or is it purely internal bookkeeping?
