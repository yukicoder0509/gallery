# Function contracts — pre-implementation reference

Signatures only, no implementation. Companion to the wireframes; scope matches `docs/PRD_v1.0_Upload_Browse_Folders.md`.

Note: `lib/folders.ts` (folder browsing/nesting queries) has since been added to `docs/File_Structure.md`.

## lib/artworks.ts

```ts
listArtworks(opts: { folderId?: string; tagId?: number; excludeHidden?: boolean; cursor?: string }): Promise<{ artworks: ArtworkCard[]; nextCursor: string | null }>
// folderId omitted -> all artworks (gallery grid). folderId set -> that folder's direct artworks only.

getArtworkById(id: string): Promise<ArtworkDetail | null>
// includes ordered images (page_index asc) for the detail page.

createArtworkFromImages(input: { title: string; description?: string; sourceUrl?: string; sourceType?: string; folderId?: string; tags: string[]; imageIds: string[] }): Promise<{ id: string } | null>

updateArtworkFolder(id: string, folderId: string | null): Promise<void>

deleteArtwork(id: string): Promise<void>
// images cascade-delete per schema.
```

## lib/images.ts

```ts
insertImage(input: { data: Buffer; mimeType: string; width: number; height: number; fileSize: number }): Promise<{ id: string }>

generateThumbnail(data: Buffer, mimeType: string): Promise<Buffer>
// Sharp-based resize, fixed max dimension, same mimeType out.

getImage(id: string, variant: "full" | "thumb"): Promise<{ data: Buffer; mimeType: string } | null>
```

## lib/folders.ts

```ts
getFolderWithSubfolders(folderId: string): Promise<{ folder: Folder | null; subfolders: Folder[] }>

getFolderPath(folderId: string): Promise<Folder[]>
// breadcrumb chain from root to folderId.

createFolder(name: string, parentId: string | null): Promise<{ id: string }>

renameFolder(id: string, name: string): Promise<void>

deleteFolder(id: string): Promise<void>
// subfolders cascade-delete, contained artworks become unfiled (folder_id = null), per schema.
```

## actions/upload.ts

```ts
uploadImage(formData: FormData): Promise<{ imageId: string } | { error: string }>
// FormData field: file. Validates MIME type, stores the image + thumbnail with artwork_id = null.

finishUpload(input: { title; description?; sourceUrl?; sourceType?; folderId?; tags: string[]; imageIds: string[] }): Promise<{ artworkId: string } | { error: string; imagesMissing?: true }>
// Creates the artwork and attaches the images in order (page_index), in one transaction.
// Also deletes images from uploads abandoned for more than a day.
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
