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
│   ├── db.ts                   # Drizzle client (one instance)
│   ├── schema.ts                # Drizzle table definitions
│   ├── migrate.ts               # applies pending drizzle/ migrations (npm run db:migrate)
│   ├── artworks.ts             # artwork queries
│   ├── images.ts               # image queries + Sharp processing
│   ├── folders.ts               # folder queries (listing, breadcrumb, nesting)
│   └── tags.ts                 # tag queries
│
├── actions/                    # server actions
│   ├── artwork.ts
│   └── upload.ts
│
├── drizzle.config.ts            # drizzle-kit config (schema path, output dir)
├── drizzle/                     # generated migrations (source of truth for the live schema)
│   ├── 0000_vengeful_joystick.sql
│   └── meta/
│
└── migrations/                  # original hand-written seed schema (reference only,
    └── 001_init.sql              # superseded by drizzle/ for actually applying migrations)
```
