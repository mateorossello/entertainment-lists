export interface NormalizedEntity {
  id: string;
  title: string;
  synopsis: string;
  posterUrl: string;
  unavailable?: boolean;
}

export interface NormalizedPaginatedResponse {
  data: NormalizedEntity[];
  hasNextPage: boolean;
}
