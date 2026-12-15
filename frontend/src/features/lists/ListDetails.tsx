import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import { PROVIDERS_CONFIGURATION } from "../../configuration/providers";
import {
  useListDetails,
  useRenameList,
  useRemoveEntityFromList,
} from "./useLists";
import { EntityGridRenderer } from "./EntityGridRenderer";
import { ConfirmationModal } from "../../components/ConfirmationModal";
import { EditIcon } from "../../components/EditIcon";

interface ActionStatus {
  type: "success" | "error";
  text: string;
}

function ListDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [actionStatus, setActionStatus] = useState<ActionStatus | null>(null);
  const [entityToRemove, setEntityToRemove] = useState<string | null>(null);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState("");
  const messageTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (messageTimeoutRef.current !== null) {
        clearTimeout(messageTimeoutRef.current);
      }
    };
  }, []);

  const {
    data: listData,
    isLoading,
    isError,
    error,
  } = useListDetails(id, isAuthenticated);

  const renameMutation = useRenameList();
  const removeMutation = useRemoveEntityFromList(id);

  const showTimedMessage = (status: ActionStatus) => {
    if (messageTimeoutRef.current !== null) {
      clearTimeout(messageTimeoutRef.current);
    }
    setActionStatus(status);
    messageTimeoutRef.current = window.setTimeout(() => {
      setActionStatus(null);
      messageTimeoutRef.current = null;
    }, 3000);
  };

  const confirmRemove = (entityId: string) => {
    setEntityToRemove(entityId);
  };

  const executeRemove = async () => {
    if (!listData || !id || !entityToRemove) return;

    try {
      await removeMutation.mutateAsync(entityToRemove);
      showTimedMessage({ type: "success", text: "Removed successfully!" });
    } catch {
      showTimedMessage({ type: "error", text: "Failed to remove item" });
    } finally {
      setEntityToRemove(null);
    }
  };

  const handleRenameSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!listData || !editedName.trim()) return;

    try {
      await renameMutation.mutateAsync({
        id: listData.id,
        name: editedName.trim(),
        provider: listData.provider,
        type: listData.type,
      });
      setIsEditingName(false);
      showTimedMessage({ type: "success", text: "Renamed successfully!" });
    } catch {
      showTimedMessage({ type: "error", text: "Failed to rename list" });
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

  const providerConfig = PROVIDERS_CONFIGURATION[listData.provider];
  const normalizedItems = providerConfig
    ? (listData.metadata ?? []).map(providerConfig.normalizeDetailItem)
    : [];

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
                  maxLength={100}
                  required
                />
                <button
                  type="submit"
                  disabled={renameMutation.isPending}
                  className="cursor-pointer px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-800 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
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
                  <EditIcon />
                </button>
              </div>
            )}

            <div className="flex space-x-2 mt-4">
              <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-semibold uppercase shadow-sm">
                {listData.provider?.toUpperCase()}
              </span>

              <span className="bg-purple-100 text-purple-800 px-3 py-1 rounded-full text-sm font-semibold uppercase shadow-sm">
                {listData.type?.toUpperCase()}
              </span>
            </div>
          </div>
        </div>

        {actionStatus && (
          <div
            className={`mb-6 p-4 rounded-lg shadow-sm font-medium border-l-4 ${
              actionStatus.type === "success"
                ? "bg-green-100 text-green-800 border-green-500"
                : "bg-red-100 text-red-800 border-red-500"
            }`}
          >
            {actionStatus.text}
          </div>
        )}

        {!listData.metadata || listData.metadata.length === 0 ? (
          <div className="text-center bg-white rounded-lg shadow-md p-12 mt-4">
            <h3 className="text-2xl text-black mb-4 font-bold">
              This list is empty!
            </h3>

            <p className="text-gray-600 mb-6 text-lg">
              Go to {providerConfig?.label ?? "the catalog"}{" "}
              {listData.type.toLowerCase()} to search and add some items.
            </p>

            <button
              onClick={() => navigate(`/${listData.type}`)}
              className="cursor-pointer bg-blue-600 text-white px-6 py-3 rounded-lg text-lg font-medium hover:bg-blue-800 transition-colors shadow-sm"
            >
              Browse {listData.type}
            </button>
          </div>
        ) : !providerConfig ? (
          <div className="text-center text-red-600 font-bold p-4">
            Unknown provider: {listData.provider}
          </div>
        ) : (
          <div className="mt-8">
            <EntityGridRenderer
              items={normalizedItems}
              onRemove={confirmRemove}
            />
          </div>
        )}
      </div>

      <ConfirmationModal
        isOpen={entityToRemove !== null}
        title="Remove Item"
        message="Are you sure you want to remove this from your list?"
        confirmText="Remove"
        isLoading={removeMutation.isPending}
        onConfirm={executeRemove}
        onCancel={() => setEntityToRemove(null)}
      />
    </div>
  );
}

export default ListDetails;
