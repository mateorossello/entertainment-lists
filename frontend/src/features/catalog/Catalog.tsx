import { useState, useEffect } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { useAuth } from "../auth/useAuth";
import { fetchCatalogEntities } from "./api";
import { AddToListModal } from "../lists/AddToListModal";
import { TrashIcon } from "../../components/TrashIcon";

interface CatalogProps {
  provider: string;
  type: string;
}

function Catalog({ provider, type }: CatalogProps) {
  const [page, setPage] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const { isAuthenticated } = useAuth();
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null);

  useEffect(() => {
    setPage(0);
    setSearchInput("");
    setSearchQuery("");
  }, [provider, type]);

  const openAddModal = (entityId: string) => {
    setSelectedEntityId(entityId);
    setShowAddModal(true);
  };

  const {
    data: catalogResponse,
    isLoading,
    isPlaceholderData,
    isError,
    error,
  } = useQuery({
    queryKey: ["catalog-entities", provider, type, page, searchQuery],
    queryFn: () => fetchCatalogEntities(provider, type, page, searchQuery),
    placeholderData: keepPreviousData,
  });

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault();
    setSearchQuery(searchInput);
    setPage(0);
  };

  const handleClearSearch = () => {
    setSearchInput("");
    setSearchQuery("");
    setPage(0);
  };

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
        <p className="text-xl text-gray-600 font-semibold">Loading {type}</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <p className="text-2xl text-red-600 font-bold mb-2">
          An error occurred
        </p>
        <p className="text-gray-600">{error.message}</p>
      </div>
    );
  }

  const items = catalogResponse?.data ?? [];

  return (
    <div className="flex flex-col flex-1 w-full">
      <div className="max-w-2xl mx-auto p-4 w-full">
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1 flex items-center">
            <input
              type="text"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder={`Search ${type} by title`}
              className="w-full pl-4 pr-10 py-2 border border-gray-300 rounded shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent text-lg"
            />

            {(searchInput || searchQuery) && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="cursor-pointer absolute right-3 text-gray-400 hover:text-red-600 transition-colors"
                aria-label="Clear search"
              >
                <TrashIcon className="h-5 w-5" />
              </button>
            )}
          </div>

          <button
            type="submit"
            className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-800 transition-colors shadow-sm text-lg cursor-pointer"
          >
            Search
          </button>
        </form>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center min-h-[50vh]">
          <p className="text-2xl text-gray-600 font-bold mb-2">
            No results found
          </p>
          <p className="text-gray-500">Try a different search</p>
        </div>
      ) : (
        <>
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 transition-opacity duration-100 ${isPlaceholderData ? "opacity-50 pointer-events-none" : "opacity-100"}`}
          >
            {items.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded shadow-2xl p-4 flex items-center"
              >
                <img
                  src={item.posterUrl}
                  className="w-1/4 h-60 rounded object-cover"
                  alt={`${item.title} poster`}
                />

                <div className="flex-1 ml-4 flex flex-col justify-between h-full">
                  <div>
                    <h3 className="text-lg font-bold mb-2">{item.title}</h3>
                    <p className="text-gray-600 line-clamp-5">
                      {item.synopsis}
                    </p>
                  </div>

                  {isAuthenticated && (
                    <div className="mt-4 flex justify-end">
                      <button
                        onClick={() => openAddModal(item.id)}
                        className="cursor-pointer bg-green-600 text-white px-4 py-2 rounded hover:bg-green-800 transition-colors text-sm font-bold"
                      >
                        Add to List
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-center items-center gap-4 p-4">
            <button
              onClick={() => handlePageChange(Math.max(page - 1, 0))}
              disabled={page === 0}
              className="w-12 h-12 flex items-center justify-center bg-blue-600 rounded-full text-white hover:bg-blue-800 disabled:bg-gray-400 disabled:cursor-not-allowed cursor-pointer transition-all duration-300 shadow hover:shadow-md"
              aria-label="Previous Page"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
            </button>

            <span className="font-bold">{page + 1}</span>

            <button
              onClick={() => handlePageChange(page + 1)}
              disabled={!catalogResponse?.hasNextPage}
              className="w-12 h-12 flex items-center justify-center bg-blue-600 rounded-full text-white hover:bg-blue-800 disabled:bg-gray-400 disabled:cursor-not-allowed cursor-pointer transition-all duration-300 shadow hover:shadow-md"
              aria-label="Next Page"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </button>
          </div>
        </>
      )}

      {selectedEntityId && (
        <AddToListModal
          isOpen={showAddModal}
          onClose={() => setShowAddModal(false)}
          entityId={selectedEntityId}
          type={type}
          provider={provider}
        />
      )}
    </div>
  );
}

export default Catalog;
