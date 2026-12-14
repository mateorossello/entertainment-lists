import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../auth/useAuth";
import { fetchListDetails, removeEntityFromList, renameList } from "./api";
import { KitsuListRenderer } from "../kitsu/ListRenderer";
import { TmdbListRenderer } from "../tmdb/ListRenderer";
import { ConfirmationModal } from "../../components/ConfirmationModal";

// TODO: replace any with a shared interface and keep the registry dynamic as new providers are added.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const LIST_RENDERERS: Record<string, React.FC<any>> = {
  KITSU: KitsuListRenderer,
  TMDB: TmdbListRenderer,
};

function ListDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [actionMessage, setActionMessage] = useState("");
  const [entityToRemove, setEntityToRemove] = useState<string | null>(null);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState("");

  const {
    data: listData,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["listDetails", id],
    queryFn: () => fetchListDetails(id as string),
    enabled: !!id && isAuthenticated,
  });

  const confirmRemove = (entityId: string) => {
    setEntityToRemove(entityId);
  };

  const executeRemove = async () => {
    if (!listData || !id || !entityToRemove) return;

    try {
      await removeEntityFromList(id, entityToRemove);

      setActionMessage("Removed successfully!");
      refetch();
      setTimeout(() => setActionMessage(""), 3000);
    } catch {
      setActionMessage("Failed to remove item");
      setTimeout(() => setActionMessage(""), 3000);
    } finally {
      setEntityToRemove(null);
    }
  };

  const handleRenameSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!listData || !editedName.trim()) return;

    try {
      await renameList(
        listData.id,
        editedName.trim(),
        listData.provider,
        listData.type,
      );
      setIsEditingName(false);
      setActionMessage("Renamed successfully!");
      refetch();
      setTimeout(() => setActionMessage(""), 3000);
    } catch {
      setActionMessage("Failed to rename list");
      setTimeout(() => setActionMessage(""), 3000);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>

        <p className="text-xl text-gray-600 font-semibold">Loading list</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <p className="text-2xl text-red-600 font-bold mb-2">
          An error occurred
        </p>

        <p className="text-gray-600">{error?.message}</p>
      </div>
    );
  }

  if (!listData) return null;

  return (
    <div className="flex-1 bg-gray-100 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div className="w-full">
            {isEditingName ? (
              <form
                onSubmit={handleRenameSubmit}
                className="flex flex-wrap items-center gap-2"
              >
                <input
                  type="text"
                  value={editedName}
                  onChange={(event) => setEditedName(event.target.value)}
                  className="px-3 py-2 text-2xl font-bold text-gray-800 bg-white border border-gray-300 rounded focus:outline-none focus:border-blue-500"
                  required
                />
                <button
                  type="submit"
                  className="cursor-pointer px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-800 font-medium"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditingName(false)}
                  className="cursor-pointer px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 font-medium"
                >
                  Cancel
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-3">
                <h1 className="text-4xl font-bold text-gray-800">
                  {listData.name}
                </h1>
                <button
                  onClick={() => {
                    setEditedName(listData.name);
                    setIsEditingName(true);
                  }}
                  className="cursor-pointer p-2 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-full transition-colors"
                  aria-label="Rename list"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                  </svg>
                </button>
              </div>
            )}

            <div className="flex space-x-2 mt-4">
              <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-semibold capitalize shadow-sm">
                {listData.provider?.toLowerCase()}
              </span>

              <span className="bg-purple-100 text-purple-800 px-3 py-1 rounded-full text-sm font-semibold capitalize shadow-sm">
                {listData.type}
              </span>
            </div>
          </div>
        </div>

        {actionMessage && (
          <div
            className={`mb-6 p-4 rounded-lg shadow-sm font-medium border-l-4 ${actionMessage.includes("success") ? "bg-green-100 text-green-800 border-green-500" : "bg-red-100 text-red-800 border-red-500"}`}
          >
            {actionMessage}
          </div>
        )}

        {!listData.metadata || listData.metadata.length === 0 ? (
          <div className="text-center bg-white rounded-lg shadow-md p-12 mt-4">
            <h3 className="text-2xl text-black mb-4 font-bold">
              This list is empty!
            </h3>

            <p className="text-gray-600 mb-6 text-lg">
              Go to {listData.provider === "KITSU" ? "Kitsu" : "the catalog"}{" "}
              {listData.type.toLowerCase()} to search and add some items.
            </p>

            <button
              onClick={() => navigate(`/${listData.type}`)}
              className="cursor-pointer bg-blue-600 text-white px-6 py-3 rounded-lg text-lg font-medium hover:bg-blue-800 transition-colors shadow-sm"
            >
              Browse {listData.type}
            </button>
          </div>
        ) : (
          <div className="mt-8">
            {(() => {
              const Renderer = LIST_RENDERERS[listData.provider];

              return Renderer ? (
                <Renderer items={listData.metadata} onRemove={confirmRemove} />
              ) : (
                <div className="text-center text-red-600 font-bold p-4">
                  Unknown provider: {listData.provider}
                </div>
              );
            })()}
          </div>
        )}
      </div>

      <ConfirmationModal
        isOpen={entityToRemove !== null}
        title="Remove Item"
        message="Are you sure you want to remove this from your list?"
        confirmText="Remove"
        onConfirm={executeRemove}
        onCancel={() => setEntityToRemove(null)}
      />
    </div>
  );
}

export default ListDetails;
