# Function contracts — pre-implementation reference

Signatures only, no implementation. Companion to the wireframes; scope matches `docs/PRD.md` v1.

Note: the file structure doc lists `lib/artworks.ts`, `lib/images.ts`, `lib/tags.ts` but no folder query module — adding `lib/folders.ts` below since folder browsing/nesting needs its own queries.

## lib/artworks.ts

```ts
listArtworks(opts: { folderId?: string; limit?: number; cursor?: string }): Promise<ArtworkCard[]>
// folderId omitted -> all artworks (gallery grid). folderId set -> that folder's direct artworks only.

getArtworkById(id: string): Promise<ArtworkDetail | null>
// includes ordered images (page_index asc) for the detail page.

createArtwork(input: { title: string; description?: string; sourceUrl?: string; sourceType?: string; folderId?: string }): Promise<{ id: string }>

updateArtworkFolder(id: string, folderId: string | null): Promise<void>

deleteArtwork(id: string): Promise<void>
// images cascade-delete per schema.
```

## lib/images.ts

```ts
insertImage(input: { artworkId: string; pageIndex: number; data: Buffer; mimeType: string; width: number; height: number; fileSize: number }): Promise<{ id: string }>

generateThumbnail(data: Buffer, mimeType: string): Promise<Buffer>
// Sharp-based resize, fixed max dimension, same mimeType out.

getImage(id: string, variant: "full" | "thumb"): Promise<{ data: Buffer; mimeType: string } | null>
```

## lib/folders.ts (new — not in original file structure doc)

```ts
listFolderContents(folderId: string | null): Promise<{ folder: Folder | null; subfolders: Folder[]; artworks: ArtworkCard[] }>
// folderId null -> root level.

getFolderPath(folderId: string): Promise<Folder[]>
// breadcrumb chain from root to folderId.

createFolder(name: string, parentId: string | null): Promise<{ id: string }>

renameFolder(id: string, name: string): Promise<void>

deleteFolder(id: string): Promise<void>
// subfolders cascade-delete, contained artworks become unfiled (folder_id = null), per schema.
```

## actions/upload.ts

```ts
uploadArtwork(formData: FormData): Promise<{ artworkId: string } | { error: string }>
// FormData fields: files (1..n), title, description?, sourceUrl?, sourceType?, folderId?.
// Validates MIME type (image/jpeg, image/png, image/webp, image/gif only) before touching the DB.
// Calls createArtwork, then insertImage + generateThumbnail per file with sequential pageIndex.
```

## actions/artwork.ts

```ts
moveArtworkAction(artworkId: string, folderId: string | null): Promise<void>
deleteArtworkAction(artworkId: string): Promise<void>
createFolderAction(name: string, parentId: string | null): Promise<{ id: string }>
renameFolderAction(id: string, name: string): Promise<void>
deleteFolderAction(id: string): Promise<void>
```

## app/api/images/[id]/route.ts

```
GET /api/images/:id?thumb=1

- :id is an images.id (uuid)
- ?thumb=1 -> serve the thumbnail column, otherwise serve data
- 404 if the row doesn't exist
- response headers: Content-Type = images.mime_type, Cache-Control: public, max-age=31536000, immutable
  (images are never edited in place, so long-lived caching is safe)
```
