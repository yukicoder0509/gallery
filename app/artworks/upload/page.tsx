import { listFoldersWithPaths } from "@/lib/folders";
import UploadForm from "@/components/UploadForm";

export default async function UploadPage({
  searchParams,
}: {
  searchParams: Promise<{ folderId?: string }>;
}) {
  const { folderId } = await searchParams;
  const folders = await listFoldersWithPaths();

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
        Upload artwork
      </h1>
      <UploadForm folders={folders} defaultFolderId={folderId} />
    </div>
  );
}
