```
my-gallery/
├── app/                        # Next.js app router
│   ├── layout.tsx              # root layout
│   ├── page.tsx                # home / gallery grid
│   ├── artworks/
│   │   ├── [id]/page.tsx       # artwork detail page
│   │   └── upload/page.tsx     # upload page
│   ├── folders/
│   │   └── [id]/page.tsx
│   └── api/
│       └── images/[id]/route.ts  # serve raw image bytes
│
├── components/                 # reusable UI components
│   ├── ArtworkCard.tsx
│   ├── TagList.tsx
│   └── FolderTree.tsx
│
├── lib/                        # backend logic lives here
│   ├── db.ts                   # db connection (one instance)
│   ├── artworks.ts             # artwork queries
│   ├── images.ts               # image queries + Sharp processing
│   └── tags.ts                 # tag queries
│
├── actions/                    # server actions
│   ├── artwork.ts
│   └── upload.ts
│
└── migrations/                 # your raw SQL files
    ├── 001_init.sql
    ├── 002_add_namespace_to_tags.sql
    └── 003_add_file_size.sql
```
