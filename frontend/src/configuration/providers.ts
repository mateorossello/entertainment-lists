import type { NormalizedEntity } from "../features/catalog/types";

const NO_IMAGE_PLACEHOLDER = "https://placehold.co/400x600?text=No+Image";

// --- Safe payload helpers ---

interface RawRecord {
  [key: string]: unknown;
}

function asRecord(value: unknown): RawRecord {
  return value && typeof value === "object" ? (value as RawRecord) : {};
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

// Backend emits { id, _unavailable: true } when a single external item fails to hydrate in getListById
function unavailableFallback(raw: RawRecord): NormalizedEntity | null {
  if (raw._unavailable === true) {
    const id = String(raw.id ?? "unknown");
    return {
      id,
      title: `Content unavailable (ID: ${id})`,
      synopsis:
        "This item could not be loaded from the external provider. You can remove it from your list.",
      posterUrl: NO_IMAGE_PLACEHOLDER,
      unavailable: true,
    };
  }
  return null;
}

// --- Provider adapters ---

function normalizeKitsuEntity(raw: unknown): NormalizedEntity {
  const root = asRecord(raw);
  const unavailable = unavailableFallback(root);
  if (unavailable) return unavailable;

  const attributes = asRecord(root.attributes);
  const posterImage = asRecord(attributes.posterImage);

  return {
    id: String(root.id ?? ""),
    title: asString(attributes.canonicalTitle, "Untitled"),
    synopsis: asString(attributes.synopsis),
    posterUrl: asString(posterImage.original, NO_IMAGE_PLACEHOLDER),
  };
}

function normalizeTmdbEntity(raw: unknown): NormalizedEntity {
  const root = asRecord(raw);
  const unavailable = unavailableFallback(root);
  if (unavailable) return unavailable;

  const posterPath = asString(root.poster_path);

  return {
    id: String(root.id ?? ""),
    title: asString(root.title) || asString(root.name, "Untitled"),
    synopsis: asString(root.overview),
    posterUrl: posterPath
      ? `https://image.tmdb.org/t/p/w500${posterPath}`
      : NO_IMAGE_PLACEHOLDER,
  };
}

// --- Provider registry (drives routes in App.tsx, Navbar menus, and Dashboard selectors) ---

export interface ProviderConfiguration {
  label: string;
  defaultType: string;
  defaultSort: string;
  types: { value: string; label: string }[];
  normalizeCatalogItem: (raw: unknown) => NormalizedEntity;
  normalizeDetailItem: (raw: unknown) => NormalizedEntity;
}

export const PROVIDERS_CONFIGURATION: Record<string, ProviderConfiguration> = {
  KITSU: {
    label: "Kitsu",
    defaultType: "anime",
    defaultSort: "-userCount",
    types: [
      { value: "anime", label: "Anime" },
      { value: "manga", label: "Manga" },
    ],
    normalizeCatalogItem: normalizeKitsuEntity,
    // Kitsu JSON:API wraps single-entity responses in { data: { id, attributes } }
    normalizeDetailItem: (raw: unknown) => {
      const root = asRecord(raw);
      const unavailable = unavailableFallback(root);
      if (unavailable) return unavailable;
      return normalizeKitsuEntity(root.data ?? root);
    },
  },
  TMDB: {
    label: "TMDB",
    defaultType: "movie",
    defaultSort: "popularity.desc",
    types: [
      { value: "movie", label: "Movies" },
      { value: "tv", label: "TV Shows" },
    ],
    normalizeCatalogItem: normalizeTmdbEntity,
    normalizeDetailItem: normalizeTmdbEntity,
  },
};
