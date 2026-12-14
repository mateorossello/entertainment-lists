import type { NormalizedEntity } from "../catalog/types";
import { TrashIcon } from "../../components/TrashIcon";

interface EntityGridRendererProps {
  items: NormalizedEntity[];
  onRemove: (entityId: string) => void;
}

export function EntityGridRenderer({
  items,
  onRemove,
}: EntityGridRendererProps) {
  const sortedItems = [...items].sort((a, b) => {
    if (Boolean(a.unavailable) !== Boolean(b.unavailable)) {
      return a.unavailable ? 1 : -1;
    }
    return a.title.localeCompare(b.title);
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-4">
      {sortedItems.map((item) => (
        <div
          key={item.id}
          className={`rounded-xl shadow-md hover:shadow-lg transition-shadow overflow-hidden flex h-64 ${
            item.unavailable
              ? "bg-amber-50 border border-amber-200"
              : "bg-white"
          }`}
        >
          <img
            src={item.posterUrl}
            className="w-1/3 object-cover h-full"
            alt={`${item.title} Poster`}
          />

          <div className="w-2/3 p-5 flex flex-col justify-between">
            <div>
              <h3 className="text-xl font-bold text-black mb-2 line-clamp-2">
                {item.title}
              </h3>

              <p className="text-gray-600 line-clamp-4 text-sm leading-relaxed">
                {item.synopsis}
              </p>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                onClick={() => onRemove(item.id)}
                className="cursor-pointer flex items-center gap-2 bg-red-50 text-red-600 hover:bg-red-100 px-4 py-2 rounded-lg transition-colors text-sm font-bold shadow-sm"
                aria-label={`Remove ${item.title}`}
              >
                <TrashIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
