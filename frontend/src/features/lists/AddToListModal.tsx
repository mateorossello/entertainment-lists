import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useUserLists, useAddEntityToList } from "./useLists";

interface AddToListModalProps {
  isOpen: boolean;
  onClose: () => void;
  entityId: string;
  type: string;
  provider: string;
}

interface ActionStatus {
  type: "success" | "error";
  text: string;
}

export function AddToListModal({
  isOpen,
  onClose,
  entityId,
  type,
  provider,
}: AddToListModalProps) {
  const [actionStatus, setActionStatus] = useState<ActionStatus | null>(null);
  const closeTimeoutRef = useRef<number | null>(null);
  const {
    data: allLists = [],
    isLoading: loadingLists,
    isError,
  } = useUserLists(isOpen);
  const addMutation = useAddEntityToList();

  useEffect(() => {
    if (!isOpen) {
      setActionStatus(null);
      if (closeTimeoutRef.current !== null) {
        clearTimeout(closeTimeoutRef.current);
        closeTimeoutRef.current = null;
      }
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current !== null) {
        clearTimeout(closeTimeoutRef.current);
      }
    };
  }, []);

  const userLists = allLists.filter(
    (list) => list.type === type && list.provider === provider,
  );

  const handleAddToList = async (listId: number) => {
    if (!entityId || addMutation.isPending) return;

    try {
      await addMutation.mutateAsync({ listId, entityId });
      setActionStatus({ type: "success", text: "Added successfully!" });
      closeTimeoutRef.current = window.setTimeout(() => onClose(), 1500);
    } catch {
      setActionStatus({ type: "error", text: "Failed to add to list" });
    }
  };

  if (!isOpen) return null;

  const displayStatus: ActionStatus | null =
    actionStatus ??
    (isError ? { type: "error", text: "Failed to load lists" } : null);

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold text-gray-800">Select a List</h2>

          <button
            onClick={onClose}
            className="cursor-pointer text-gray-500 hover:text-gray-800 text-2xl leading-none"
          >
            &times;
          </button>
        </div>

        {displayStatus && (
          <div
            className={`mb-4 px-4 py-3 rounded ${
              displayStatus.type === "success"
                ? "bg-green-100 text-green-700"
                : "bg-red-100 text-red-700"
            }`}
          >
            {displayStatus.text}
          </div>
        )}

        {loadingLists ? (
          <div className="text-center py-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
            <p className="text-gray-600 mb-2">Loading {type} lists</p>
          </div>
        ) : userLists.length === 0 ? (
          <div className="text-center py-4">
            <p className="text-gray-600 mb-4">
              You don't have any {type} lists.
            </p>
            <Link
              to="/dashboard"
              onClick={onClose}
              className="inline-block px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-800 transition-colors"
            >
              Go to My Lists
            </Link>
          </div>
        ) : (
          <div className="max-h-60 overflow-y-auto space-y-2">
            {userLists.map((list) => (
              <button
                key={list.id}
                onClick={() => handleAddToList(list.id)}
                disabled={addMutation.isPending}
                className="cursor-pointer w-full text-left px-4 py-3 bg-gray-50 hover:bg-blue-50 border border-gray-200 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="font-bold text-gray-800">{list.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
