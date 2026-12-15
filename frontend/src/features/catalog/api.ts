import { fetchPublic } from "../../api/api";
import { PROVIDERS_CONFIGURATION } from "../../configuration/providers";
import type { NormalizedPaginatedResponse } from "./types";

interface RawPaginatedResponse {
  data: unknown[];
  hasNextPage: boolean;
}

export const fetchCatalogEntities = async (
  provider: string,
  type: string,
  page: number,
  searchQuery: string,
): Promise<NormalizedPaginatedResponse> => {
  const configuration = PROVIDERS_CONFIGURATION[provider];
  if (!configuration) {
    throw new Error(`Unknown provider: ${provider}`);
  }

  const params = new URLSearchParams({
    type,
    page: String(page),
    sort: configuration.defaultSort,
    provider,
  });

  if (searchQuery) {
    params.append("query", searchQuery);
  }

  const endpoint = searchQuery
    ? "/entertainment-entity/search"
    : "/entertainment-entity";

  const rawResponse: RawPaginatedResponse = await fetchPublic(
    `${endpoint}?${params.toString()}`,
  );

  // Normalize provider-specific payloads into a single shape for the shared Catalog UI
  return {
    data: (rawResponse.data ?? []).map(configuration.normalizeCatalogItem),
    hasNextPage: Boolean(rawResponse.hasNextPage),
  };
};
