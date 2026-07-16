import { listTagsWithCounts } from "@/lib/tags";
import TagManager from "@/components/TagManager";

export default async function TagsPage() {
  const tags = await listTagsWithCounts();

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
        Tags
      </h1>
      <TagManager tags={tags} />
    </div>
  );
}
