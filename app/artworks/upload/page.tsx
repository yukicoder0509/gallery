import { listFoldersWithPaths } from "@/lib/folders";
import { listTags } from "@/lib/tags";
import UploadForm from "@/components/UploadForm";

export default async function UploadPage({
  searchParams,
}: {
  searchParams: Promise<{ folderId?: string }>;
}) {
  const { folderId } = await searchParams;
  const folders = await listFoldersWithPaths();
  const tags = await listTags();

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
        Upload artwork
      </h1>
      <UploadForm
        folders={folders}
        defaultFolderId={folderId}
        tagSuggestions={tags.map((t) => t.name)}
      />
    </div>
  );
}
